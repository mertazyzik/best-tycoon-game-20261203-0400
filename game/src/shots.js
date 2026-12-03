// Screenshot scenes: each one stages the real game — the same state, simulation
// and renderer the player gets — into a fixed frame, so the screenshots are true
// renders of the game's own code. A fixed seed makes every scene reproducible.
import { SCREEN_PLAY, SCREEN_PROFIT, SCREEN_TITLE } from './render.js';
import { buildOn, createState } from './state.js';
import { autopilot, startRun, stepWorld } from './simulation.js';

const STEP = 1 / 30;

function runSim(state, seconds, drive) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (state.over) break;
    if (drive && i % 30 === 0) drive(state);
    stepWorld(state, STEP);
  }
}

/** Stage `name` (title | build | customers | profit) and return its state. */
export function stageShot(name, seed = 7) {
  const state = createState(seed);
  if (name === 'title') {
    // A lived-in street behind the title card.
    buildOn(state, 0, 'kopi');
    buildOn(state, 1, 'goreng');
    buildOn(state, 5, 'mie');
    state.money = 380;
    state.screen = SCREEN_TITLE;
    return state;
  }
  if (name === 'build') {
    startRun(state);
    buildOn(state, 0, 'kopi');
    buildOn(state, 1, 'goreng');
    state.money = 640;
    state.day = 3;
    state.log = [
      'Day 2 bills: rent $20 + wages $0 + upkeep $8.',
      'Day 3 — Sunny · Office rush hour',
    ];
    state.selectedSlot = 2;
    state.screen = SCREEN_PLAY;
    return state;
  }
  if (name === 'customers') {
    startRun(state);
    runSim(state, 95, autopilot);
    state.selectedSlot = null;
    state.screen = SCREEN_PLAY;
    return state;
  }
  // profit: play the whole run out with the autopilot, whatever the ledger says.
  startRun(state);
  runSim(state, 30 * 20 + 5, autopilot);
  if (!state.over) {
    state.over = true;
    state.screen = SCREEN_PROFIT;
  }
  state.selectedSlot = null;
  return state;
}

export const SHOT_NAMES = ['title', 'build', 'customers', 'profit'];
