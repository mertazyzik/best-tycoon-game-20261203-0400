// Mouse + keyboard input: hit-tests slots, HUD buttons and panel buttons, and
// turns them into state changes. It never draws anything.
import { BUILDING_ORDER, SLOTS, START_MONEY } from './config.js';
import { buildOn, hireStaff, sellBuilding, upgradeBuilding } from './state.js';
import { hudButtons, panelButtons } from './render.js';
import { startRun } from './simulation.js';

function pointIn(x, y, r) {
  return x >= r.x && x <= r.x + r.width && y >= r.y && y <= r.y + r.height;
}

export function handleClick(state, x, y, sounds) {
  if (state.screen === 'title') {
    startRun(state);
    sounds.click();
    return;
  }
  if (state.screen === 'profit') return;
  // HUD buttons first.
  for (const b of hudButtons()) {
    if (pointIn(x, y, b)) {
      if (b.id === 'speed:0') state.paused = !state.paused;
      else if (b.id === 'speed:1') { state.paused = false; state.speed = 1; }
      else if (b.id === 'speed:2') { state.paused = false; state.speed = 2; }
      else if (b.id === 'mute') state.muted = !state.muted;
      sounds.click();
      return;
    }
  }
  // Panel buttons.
  for (const b of panelButtons(state)) {
    if (pointIn(x, y, b)) {
      if (b.id === 'close') {
        state.selectedSlot = null;
      } else if (b.id.startsWith('build:')) {
        const type = b.id.slice(6);
        if (buildOn(state, state.selectedSlot, type)) {
          sounds.build();
          state.selectedSlot = null;
        } else sounds.error();
      } else if (b.id === 'upgrade') {
        if (upgradeBuilding(state, state.selectedSlot)) sounds.build(); else sounds.error();
      } else if (b.id === 'hire') {
        if (hireStaff(state, state.selectedSlot)) sounds.build(); else sounds.error();
      } else if (b.id === 'sell') {
        sellBuilding(state, state.selectedSlot);
        sounds.click();
        state.selectedSlot = null;
      }
      return;
    }
  }
  // Slots.
  for (let i = 0; i < SLOTS.length; i += 1) {
    if (pointIn(x, y, SLOTS[i])) {
      state.selectedSlot = state.selectedSlot === i ? null : i;
      sounds.click();
      return;
    }
  }
  state.selectedSlot = null;
}

export function handleKey(state, key, sounds) {
  const k = key.toLowerCase();
  if (state.screen === 'title' && (k === 'enter' || k === ' ')) {
    startRun(state);
    sounds.click();
    return;
  }
  if (state.screen === 'profit' && k === 'r') {
    const seed = (state.seed + 1) >>> 0;
    const fresh = state;
    Object.assign(fresh, {
      seed, money: START_MONEY, day: 1, dayTime: 0, weather: 'sunny', event: null,
      speed: 1, paused: false, slots: SLOTS.map(() => null), customers: [],
      coins: [], log: ['A fresh street, a fresh ledger.'], selectedSlot: null,
      over: false, won: false, bankrupt: false,
      ledger: { earned: 0, buildSpent: 0, upgradeSpent: 0, hireSpent: 0, wages: 0, rent: 0, upkeep: 0 },
      servedTotal: 0, builtTotal: 0, screen: 'play',
    });
    startRun(fresh);
    return;
  }
  if (state.screen !== 'play') return;
  if (k === 'escape') {
    state.selectedSlot = null;
    return;
  }
  if (k === ' ' || k === 'p') {
    state.paused = !state.paused;
    return;
  }
  // Number keys build on a selected empty plot; otherwise 1/2 set the speed.
  if (state.selectedSlot !== null && !state.slots[state.selectedSlot]) {
    const idx = ['1', '2', '3', '4'].indexOf(k);
    if (idx >= 0) {
      const type = BUILDING_ORDER[idx];
      if (buildOn(state, state.selectedSlot, type)) {
        sounds.build();
        state.selectedSlot = null;
      } else sounds.error();
      return;
    }
  }
  if (k === '1' || k === '2') {
    state.paused = false;
    state.speed = Number(k);
    return;
  }
}

export function handleHover(state, x, y) {
  state.hoverSlot = -1;
  if (state.screen !== 'play') return;
  for (let i = 0; i < SLOTS.length; i += 1) {
    if (pointIn(x, y, SLOTS[i])) {
      state.hoverSlot = i;
      return;
    }
  }
}
