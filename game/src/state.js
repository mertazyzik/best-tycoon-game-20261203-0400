// The game state and the economy's pure rules: what a building costs, what it
// earns, what a day costs, and what the run is worth. No drawing, no input here.
import {
  BUILDING_TYPES, DAILY_RENT, GOAL_NET_WORTH, HIRE_COST, MAX_DAY, MAX_LEVEL,
  MAX_STAFF, SELL_FRACTION, SLOTS, START_MONEY, UPKEEP_PER_LEVEL,
  WAGE_PER_STAFF,
} from './config.js';
import { makeRandom } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PROFIT = 'profit';

export function createState(seed) {
  return {
    seed,
    rng: makeRandom(seed),
    screen: SCREEN_TITLE,
    money: START_MONEY,
    day: 1,
    dayTime: 0,
    weather: 'sunny',
    event: null,
    speed: 1,
    paused: false,
    muted: false,
    slots: SLOTS.map(() => null),
    customers: [],
    coins: [],
    log: ['Welcome to Sunrise Street! Build your first stall.'],
    selectedSlot: null,
    hoverSlot: -1,
    over: false,
    won: false,
    bankrupt: false,
    ledger: { earned: 0, buildSpent: 0, upgradeSpent: 0, hireSpent: 0, wages: 0, rent: 0, upkeep: 0 },
    servedTotal: 0,
    builtTotal: 0,
    best: 0,
  };
}

export function buildingDef(type) {
  return BUILDING_TYPES[type];
}

/** Price a customer pays at a building: base price, level bonus, event bonus. */
export function sellPrice(building, event) {
  const def = buildingDef(building.type);
  const levelBonus = 1 + 0.5 * (building.level - 1);
  const eventBonus = event ? event.price : 1;
  return Math.round(def.price * levelBonus * eventBonus);
}

/** Seconds one customer occupies the counter: faster with more staff. */
export function serviceTime(building) {
  const def = buildingDef(building.type);
  return def.service / (1 + 0.4 * building.staff);
}

export function upgradeCost(building) {
  if (building.level >= MAX_LEVEL) return null;
  const def = buildingDef(building.type);
  return Math.round(def.cost * building.level);
}

export function hireCost() {
  return HIRE_COST;
}

export function sellValue(building) {
  return Math.round(building.invested * SELL_FRACTION);
}

export function dailyCost(state) {
  let wages = 0;
  let upkeep = 0;
  for (const b of state.slots) {
    if (!b) continue;
    wages += b.staff * WAGE_PER_STAFF;
    upkeep += b.level * UPKEEP_PER_LEVEL;
  }
  return { rent: DAILY_RENT, wages, upkeep, total: DAILY_RENT + wages + upkeep };
}

export function netWorth(state) {
  let value = state.money;
  for (const b of state.slots) {
    if (b) value += sellValue(b);
  }
  return value;
}

export function goalProgress(state) {
  return Math.min(1, Math.max(0, netWorth(state) / GOAL_NET_WORTH));
}

export function canAfford(state, amount) {
  return state.money >= amount;
}

/** Try to build on an empty slot. Returns true when the money moved. */
export function buildOn(state, slotIndex, type) {
  const def = buildingDef(type);
  if (state.slots[slotIndex] || !def || state.money < def.cost) return false;
  state.money -= def.cost;
  state.ledger.buildSpent += def.cost;
  state.slots[slotIndex] = {
    type, level: 1, staff: 0, invested: def.cost,
    served: 0, earned: 0, serving: [], queue: [],
  };
  state.builtTotal += 1;
  return true;
}

export function upgradeBuilding(state, slotIndex) {
  const b = state.slots[slotIndex];
  if (!b) return false;
  const cost = upgradeCost(b);
  if (cost === null || state.money < cost) return false;
  state.money -= cost;
  state.ledger.upgradeSpent += cost;
  b.level += 1;
  b.invested += cost;
  return true;
}

export function hireStaff(state, slotIndex) {
  const b = state.slots[slotIndex];
  if (!b || b.staff >= MAX_STAFF || state.money < HIRE_COST) return false;
  state.money -= HIRE_COST;
  state.ledger.hireSpent += HIRE_COST;
  b.staff += 1;
  b.invested += HIRE_COST;
  return true;
}

export function sellBuilding(state, slotIndex) {
  const b = state.slots[slotIndex];
  if (!b) return false;
  const value = sellValue(b);
  state.money += value;
  for (const c of [...b.serving, ...b.queue]) c.state = 'leaving';
  state.slots[slotIndex] = null;
  return value;
}

export function addLog(state, text) {
  state.log.push(text);
  if (state.log.length > 4) state.log.shift();
}

export function profitOf(state) {
  const l = state.ledger;
  return l.earned - l.buildSpent - l.upgradeSpent - l.hireSpent - l.wages - l.rent - l.upkeep;
}

export function dayLabel(state) {
  return `DAY ${state.day}/${MAX_DAY}`;
}
