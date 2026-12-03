// The simulation: customers walk in, queue, pay and leave; days tick over with
// weather, events and bills; the run ends at Day 30 or bankruptcy. Pure logic —
// the renderer only reads what this leaves behind.
import {
  BUILDING_ORDER, BUILDING_TYPES, DAY_SECONDS, EVENTS, GOAL_NET_WORTH,
  MAX_DAY, SLOTS, STREET_TOP, WEATHERS,
} from './config.js';
import {
  addLog, buildOn, dailyCost, hireStaff, netWorth, sellPrice, serviceTime,
} from './state.js';

const CUSTOMER_COLORS = ['#e63946', '#2a9d8f', '#e9c46a', '#4361ee', '#f72585', '#7209b7', '#fb8500'];

function openBuildings(state) {
  const out = [];
  for (let i = 0; i < state.slots.length; i += 1) {
    if (state.slots[i]) out.push(i);
  }
  return out;
}

function trafficFactor(state) {
  const weather = WEATHERS[state.weather].factor;
  const event = state.event ? state.event.traffic : 1;
  return weather * event;
}

function spawnCustomer(state) {
  const open = openBuildings(state);
  if (open.length === 0) return;
  const target = open[Math.floor(state.rng.next() * open.length)];
  const fromLeft = state.rng.chance(0.5);
  const slot = SLOTS[target];
  const customer = {
    id: state.servedTotal + state.customers.length + 1,
    x: fromLeft ? -30 : 1310,
    y: STREET_TOP + 34 + state.rng.range(0, 90),
    speed: state.rng.range(55, 95),
    color: state.rng.pick(CUSTOMER_COLORS),
    target,
    state: 'walking',
    wait: 0,
    serveLeft: 0,
    paid: 0,
    patience: state.rng.range(9, 16),
    fromLeft,
  };
  state.slots[target].queue.push(customer);
  state.customers.push(customer);
}

/** Where a customer stands while it waits or is served at a building. */
function standSpot(slotIndex, place) {
  const slot = SLOTS[slotIndex];
  return {
    x: slot.x + 30 + place * 30,
    y: slot.y + slot.height - 12,
  };
}

function stepCustomer(state, c, dt) {
  const building = state.slots[c.target];
  if (!building || c.state === 'leaving') {
    if (building) {
      const qi = building.queue.indexOf(c);
      if (qi >= 0) building.queue.splice(qi, 1);
      const si = building.serving.indexOf(c);
      if (si >= 0) building.serving.splice(si, 1);
    }
    c.state = 'leaving';
    const exitX = c.fromLeft ? -40 : 1320;
    const dx = exitX - c.x;
    c.x += Math.sign(dx) * c.speed * dt;
    if ((c.fromLeft && c.x <= -40) || (!c.fromLeft && c.x >= 1320)) c.gone = true;
    return;
  }
  if (c.state === 'walking') {
    const spot = standSpot(c.target, building.queue.indexOf(c));
    const dx = spot.x - c.x;
    const dy = spot.y - c.y;
    const dist = Math.hypot(dx, dy);
    const step = c.speed * dt;
    if (dist <= step + 2) {
      c.x = spot.x;
      c.y = spot.y;
      c.state = 'queue';
      c.wait = 0;
    } else {
      c.x += (dx / dist) * step;
      c.y += (dy / dist) * step;
    }
    return;
  }
  if (c.state === 'queue') {
    c.wait += dt;
    if (c.wait > c.patience) {
      // Gave up waiting: leaves angry, no sale.
      const idx = building.queue.indexOf(c);
      if (idx >= 0) building.queue.splice(idx, 1);
      c.state = 'leaving';
      addLog(state, 'A customer walked off — the queue was too slow.');
      return;
    }
    const serving = building.serving.length;
    const capacity = BUILDING_TYPES[building.type].capacity;
    if (serving < capacity && building.queue[0] === c) {
      building.queue.shift();
      building.serving.push(c);
      c.state = 'served';
      c.serveLeft = serviceTime(building);
    }
    return;
  }
  if (c.state === 'served') {
    c.serveLeft -= dt;
    if (c.serveLeft <= 0) {
      const idx = building.serving.indexOf(c);
      if (idx >= 0) building.serving.splice(idx, 1);
      const price = sellPrice(building, state.event);
      c.paid = price;
      state.money += price;
      state.ledger.earned += price;
      building.earned += price;
      building.served += 1;
      state.servedTotal += 1;
      const slot = SLOTS[c.target];
      state.coins.push({
        x: slot.x + slot.width / 2, y: slot.y + 30,
        text: `+$${price}`, life: 1.1, max: 1.1,
      });
      c.state = 'leaving';
    }
  }
}

function rollDay(state) {
  state.weather = state.rng.pick(['sunny', 'sunny', 'sunny', 'cloudy', 'cloudy', 'rainy']);
  state.event = state.rng.chance(0.3) ? state.rng.pick(EVENTS) : null;
  const bits = [`Day ${state.day} — ${WEATHERS[state.weather].label}`];
  if (state.event) bits.push(state.event.label);
  addLog(state, bits.join(' · '));
}

function endDay(state) {
  const cost = dailyCost(state);
  state.money -= cost.total;
  state.ledger.rent += cost.rent;
  state.ledger.wages += cost.wages;
  state.ledger.upkeep += cost.upkeep;
  addLog(state, `Day ${state.day} bills: rent $${cost.rent} + wages $${cost.wages} + upkeep $${cost.upkeep}.`);
  if (state.money < 0) {
    state.over = true;
    state.bankrupt = true;
    state.screen = 'profit';
    addLog(state, 'Bankrupt! The stalls go dark.');
    return;
  }
  if (state.day >= MAX_DAY) {
    state.over = true;
    state.won = netWorth(state) >= GOAL_NET_WORTH;
    state.screen = 'profit';
    addLog(state, state.won ? 'Goal reached — Sunrise Street is yours!' : 'Day 30 is over. The ledger closes.');
    return;
  }
  state.day += 1;
  state.dayTime = 0;
  rollDay(state);
}

/** Advance the world by dt seconds of game time. */
export function stepWorld(state, dt) {
  if (state.screen !== 'play' || state.over || state.paused) return;
  state.dayTime += dt;
  const open = openBuildings(state).length;
  if (open > 0) {
    const rate = 0.85 * (1 + 0.18 * open) * trafficFactor(state);
    state.spawnAcc = (state.spawnAcc || 0) + rate * dt;
    while (state.spawnAcc >= 1) {
      state.spawnAcc -= 1;
      spawnCustomer(state);
    }
  }
  for (const c of state.customers) stepCustomer(state, c, dt);
  state.customers = state.customers.filter((c) => !c.gone);
  for (const coin of state.coins) {
    coin.life -= dt;
    coin.y -= 26 * dt;
  }
  state.coins = state.coins.filter((coin) => coin.life > 0);
  if (state.dayTime >= DAY_SECONDS) endDay(state);
}

/** Start a fresh run from the title screen. */
export function startRun(state) {
  const fresh = state;
  fresh.screen = 'play';
  fresh.dayTime = 0;
  rollDay(fresh);
}

/**
 * The screenshot autopilot: a simple greedy manager — build the cheapest stall it
 * can afford on a free slot, upgrade when flush, hire one staffer per stall.
 * Used only to stage the customer and profit screenshots through the real
 * simulation.
 */
export function autopilot(state) {
  const free = state.slots.findIndex((b) => b === null);
  if (free >= 0) {
    // Diversify first: while a type is missing from the street, only build a
    // missing type (the dearest affordable one) and save up otherwise; once
    // all four types are present, fill spare plots with the fewest-held type.
    const counts = {};
    for (const b of state.slots) if (b) counts[b.type] = (counts[b.type] || 0) + 1;
    const missing = BUILDING_ORDER.filter((k) => !(counts[k] > 0));
    const pool = missing.length > 0 ? missing : BUILDING_ORDER;
    let pick = null;
    for (const key of pool) {
      if (state.money < BUILDING_TYPES[key].cost + 80) continue;
      if (pick === null || (counts[key] || 0) < (counts[pick] || 0) ||
        ((counts[key] || 0) === (counts[pick] || 0) && BUILDING_TYPES[key].cost > BUILDING_TYPES[pick].cost)) pick = key;
    }
    if (pick) buildOn(state, free, pick);
  }
  const typesPresent = new Set(state.slots.filter(Boolean).map((b) => b.type)).size;
  const fullMenu = typesPresent >= BUILDING_ORDER.length;
  if (fullMenu && state.money > 900) {
    for (let i = 0; i < state.slots.length; i += 1) {
      const b = state.slots[i];
      if (b && b.level < 3 && state.money > 900) {
        const cost = Math.round(BUILDING_TYPES[b.type].cost * b.level);
        if (state.money - cost > 200) {
          state.money -= cost;
          state.ledger.upgradeSpent += cost;
          b.level += 1;
          b.invested += cost;
        }
      }
    }
  }
  if (fullMenu && state.money > 600) {
    for (let i = 0; i < state.slots.length; i += 1) {
      const b = state.slots[i];
      if (b && b.staff < 1 && state.money > 600) hireStaff(state, i);
    }
  }
}
