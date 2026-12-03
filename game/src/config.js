// Game-wide constants for Warung Kopi Tycoon: a street-coffee-stall tycoon game.
// One clear job: every number the rules use, in one place, so the economy can be
// tuned without touching the simulation or the renderer.
export const VIEW = { width: 1280, height: 720 };
export const HUD_HEIGHT = 60;
export const STREET_TOP = 556;
export const DAY_SECONDS = 20;
export const START_MONEY = 500;
export const GOAL_NET_WORTH = 5000;
export const MAX_DAY = 30;
export const DAILY_RENT = 20;
export const WAGE_PER_STAFF = 10;
export const UPKEEP_PER_LEVEL = 4;
export const HIRE_COST = 60;
export const MAX_STAFF = 3;
export const MAX_LEVEL = 3;
export const SELL_FRACTION = 0.6;

// The plot: 8 buildable slots in 4 columns x 2 rows.
export const SLOTS = [];
for (let row = 0; row < 2; row += 1) {
  for (let col = 0; col < 4; col += 1) {
    SLOTS.push({
      index: row * 4 + col,
      x: 36 + col * 308,
      y: 84 + row * 196,
      width: 288,
      height: 176,
    });
  }
}

// Four building types. Each has its own look, price and pace: cheap snacks turn
// fast, the juice bar is slow but pays best. Costs are what the build menu shows.
export const BUILDING_TYPES = {
  kopi: {
    key: 'kopi',
    name: 'Kopi Cart',
    tag: 'Slow-brewed street coffee',
    cost: 120,
    price: 7,
    service: 3.0,
    capacity: 2,
    body: '#8b5a2b',
    roof: '#f4a259',
    accent: '#fff3e0',
  },
  goreng: {
    key: 'goreng',
    name: 'Gorengan Stand',
    tag: 'Crispy fried snacks',
    cost: 200,
    price: 5,
    service: 1.8,
    capacity: 3,
    body: '#c1440e',
    roof: '#ffd23f',
    accent: '#fff8e1',
  },
  mie: {
    key: 'mie',
    name: 'Mie Cart',
    tag: 'Steaming noodle cart',
    cost: 350,
    price: 11,
    service: 4.2,
    capacity: 3,
    body: '#2e86ab',
    roof: '#7fb069',
    accent: '#e8f6ff',
  },
  juice: {
    key: 'juice',
    name: 'Juice Bar',
    tag: 'Fresh tropical juice',
    cost: 500,
    price: 15,
    service: 4.6,
    capacity: 2,
    body: '#6a994e',
    roof: '#f25c54',
    accent: '#f1faee',
  },
};
export const BUILDING_ORDER = ['kopi', 'goreng', 'mie', 'juice'];

export const WEATHERS = {
  sunny: { label: 'Sunny', factor: 1.0, icon: '☀' },
  cloudy: { label: 'Cloudy', factor: 0.85, icon: '☁' },
  rainy: { label: 'Rainy', factor: 0.55, icon: '☂' },
};

// One-day events: a headline, a traffic multiplier and a price multiplier.
export const EVENTS = [
  { key: 'festival', label: 'Street festival! Big crowds', traffic: 1.6, price: 1.0 },
  { key: 'critic', label: 'Food critic — prices up', traffic: 1.0, price: 1.5 },
  { key: 'blackout', label: 'Power cut — slow service', traffic: 0.7, price: 1.0 },
  { key: 'rush', label: 'Office rush hour', traffic: 1.35, price: 1.0 },
];

export const RANKS = [
  { min: 5000, title: 'Street Legend' },
  { min: 3500, title: 'Market Master' },
  { min: 2000, title: 'Stall Star' },
  { min: 1000, title: 'Corner Regular' },
  { min: 0, title: 'First Timer' },
];
