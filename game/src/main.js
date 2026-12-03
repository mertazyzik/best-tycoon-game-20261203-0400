// Entry point: wires the canvas, the loop and the input together, and exposes
// the live state for playtests. `?shot=<name>` stages a screenshot scene instead
// of starting at the title screen.
import { VIEW } from './config.js';
import { createState } from './state.js';
import { stepWorld } from './simulation.js';
import { draw } from './render.js';
import { handleClick, handleHover, handleKey } from './input.js';
import { makeSounds } from './audio.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || '7');

const canvas = document.getElementById('game');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const ctx = canvas.getContext('2d');

const state = shotName ? stageShot(shotName, seed) : createState(seed);
const sounds = makeSounds(state);
let lastTime = performance.now();
let prevCoins = 0;
let prevDay = state.day;
let prevServed = state.servedTotal;

function toGameCoords(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW.width,
    y: ((event.clientY - rect.top) / rect.height) * VIEW.height,
  };
}

canvas.addEventListener('click', (event) => {
  const p = toGameCoords(event);
  handleClick(state, p.x, p.y, sounds);
});
canvas.addEventListener('mousemove', (event) => {
  const p = toGameCoords(event);
  handleHover(state, p.x, p.y);
});
window.addEventListener('keydown', (event) => {
  if ([' ', 'ArrowUp', 'ArrowDown'].includes(event.key)) event.preventDefault();
  handleKey(state, event.key, sounds);
});

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  if (!shotName) {
    const scaled = state.paused ? 0 : dt * state.speed;
    if (scaled > 0) stepWorld(state, scaled);
    if (state.coins.length > prevCoins) sounds.coin();
    if (state.day !== prevDay) sounds.day();
    if (state.over && !state._fanfare) {
      state._fanfare = true;
      if (state.won) sounds.win();
    }
    prevCoins = state.coins.length;
    prevDay = state.day;
    prevServed = state.servedTotal;
  }
  draw(ctx, state, now / 1000);
  requestAnimationFrame(frame);
}

// Test hooks: the playtest drives the game through these, never by editing state.
window.__GAME = {
  state,
  start() { state.screen = 'play'; },
  click(x, y) { handleClick(state, x, y, sounds); },
  key(k) { handleKey(state, k, sounds); },
  step(seconds) {
    const steps = Math.round(seconds / (1 / 30));
    for (let i = 0; i < steps; i += 1) stepWorld(state, 1 / 30);
  },
};

requestAnimationFrame(frame);
