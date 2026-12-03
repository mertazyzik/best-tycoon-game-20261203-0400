// The renderer: everything the player sees, drawn on one 2D canvas — the street,
// the stalls, the customers, the HUD strip, the build/detail panels, the title
// screen and the profit screen. It only reads state; it never changes it.
import {
  BUILDING_ORDER, BUILDING_TYPES, DAY_SECONDS, GOAL_NET_WORTH, MAX_DAY,
  MAX_LEVEL, MAX_STAFF, RANKS, SLOTS, STREET_TOP, UPKEEP_PER_LEVEL, VIEW,
  WAGE_PER_STAFF, WEATHERS,
} from './config.js';
import {
  goalProgress, hireCost, netWorth, profitOf, sellPrice, sellValue, upgradeCost,
} from './state.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PROFIT = 'profit';

const PANEL = { x: 872, y: 84, width: 372, height: 384 };

function money(n) {
  const sign = n < 0 ? '-' : '';
  return `${sign}$${Math.abs(Math.round(n)).toLocaleString('en-US')}`;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'left', weight = '700') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

/** Panel buttons the input layer hit-tests. Same geometry as drawn. */
export function panelButtons(state) {
  const buttons = [];
  if (state.screen !== SCREEN_PLAY || state.selectedSlot === null) return buttons;
  const slot = state.slots[state.selectedSlot];
  const close = { id: 'close', x: PANEL.x + PANEL.width - 44, y: PANEL.y + 10, width: 32, height: 32 };
  buttons.push(close);
  if (!slot) {
    BUILDING_ORDER.forEach((key, i) => {
      buttons.push({
        id: `build:${key}`,
        x: PANEL.x + 14, y: PANEL.y + 62 + i * 78, width: PANEL.width - 28, height: 70,
      });
    });
  } else {
    buttons.push({ id: 'upgrade', x: PANEL.x + 14, y: PANEL.y + 218, width: 168, height: 44 });
    buttons.push({ id: 'hire', x: PANEL.x + 190, y: PANEL.y + 218, width: 168, height: 44 });
    buttons.push({ id: 'sell', x: PANEL.x + 14, y: PANEL.y + 272, width: 344, height: 44 });
  }
  return buttons;
}

export function hudButtons() {
  return [
    { id: 'speed:0', x: 1064, y: 12, width: 44, height: 36 },
    { id: 'speed:1', x: 1112, y: 12, width: 44, height: 36 },
    { id: 'speed:2', x: 1160, y: 12, width: 44, height: 36 },
    { id: 'mute', x: 1216, y: 12, width: 44, height: 36 },
  ];
}

function drawSky(ctx, state) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  if (state.weather === 'rainy') {
    g.addColorStop(0, '#5d6d7e');
    g.addColorStop(0.55, '#7f8c8d');
    g.addColorStop(1, '#95a5a6');
  } else if (state.weather === 'cloudy') {
    g.addColorStop(0, '#f7dc6f');
    g.addColorStop(0.55, '#fdebd0');
    g.addColorStop(1, '#fad7a0');
  } else {
    g.addColorStop(0, '#2e86ab');
    g.addColorStop(0.55, '#aed6f1');
    g.addColorStop(1, '#fdebd0');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Sun.
  ctx.fillStyle = state.weather === 'rainy' ? '#f9e79f' : '#ffd23f';
  ctx.beginPath();
  ctx.arc(1120, 44, 26, 0, Math.PI * 2);
  ctx.fill();
  // Distant skyline.
  ctx.fillStyle = 'rgba(46, 64, 83, 0.25)';
  const skyline = [90, 150, 110, 180, 130, 170, 100, 160, 120];
  let sx = 0;
  for (const h of skyline) {
    ctx.fillRect(sx, 300 - h, 150, h);
    sx += 150;
  }
  // Ground.
  ctx.fillStyle = '#7fb069';
  ctx.fillRect(0, 64, VIEW.width, STREET_TOP - 64);
  ctx.fillStyle = '#d9c9a3';
  ctx.fillRect(0, STREET_TOP, VIEW.width, 64);
  // Road.
  ctx.fillStyle = '#5d6d7e';
  ctx.fillRect(0, STREET_TOP + 64, VIEW.width, VIEW.height - STREET_TOP - 64);
  ctx.fillStyle = '#f7dc6f';
  for (let x = 20; x < VIEW.width; x += 90) ctx.fillRect(x, STREET_TOP + 108, 48, 6);
}

function drawBuilding(ctx, slot, building) {
  const def = BUILDING_TYPES[building.type];
  const { x, y, width, height } = slot;
  const bx = x + 14;
  const bw = width - 28;
  const by = y + 34;
  const bh = height - 62;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(x + width / 2, y + height - 8, bw / 2, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  // Awning stripes.
  for (let i = 0; i < 6; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? def.roof : def.accent;
    ctx.fillRect(bx + (i * bw) / 6, by - 16, bw / 6 + 1, 20);
  }
  ctx.fillStyle = def.body;
  roundRect(ctx, bx, by + 4, bw, bh - 8, 10);
  ctx.fill();
  // Counter line.
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(bx, by + bh - 34, bw, 6);
  // Type-specific silhouette.
  if (building.type === 'kopi') {
    ctx.fillStyle = '#fff3e0';
    roundRect(ctx, bx + bw / 2 - 26, by - 34, 52, 30, 6);
    ctx.fill();
    ctx.fillStyle = '#6f4e37';
    ctx.fillRect(bx + bw / 2 - 20, by - 28, 40, 6);
    ctx.fillStyle = '#2c2c2c';
    ctx.beginPath();
    ctx.arc(bx + 34, by + bh + 2, 12, 0, Math.PI * 2);
    ctx.arc(bx + bw - 34, by + bh + 2, 12, 0, Math.PI * 2);
    ctx.fill();
  } else if (building.type === 'goreng') {
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.moveTo(bx - 6, by + 4);
    ctx.lineTo(bx + bw / 2, by - 22);
    ctx.lineTo(bx + bw + 6, by + 4);
    ctx.closePath();
    ctx.fill();
    // Fryer basket on the counter: a slatted tray, no face.
    ctx.fillStyle = '#7b2d0e';
    roundRect(ctx, bx + bw / 2 - 30, by + bh - 58, 60, 18, 4);
    ctx.fill();
    ctx.fillStyle = '#f4a259';
    for (let i = 0; i < 4; i += 1) ctx.fillRect(bx + bw / 2 - 24 + i * 14, by + bh - 56, 6, 14);
  } else if (building.type === 'mie') {
    ctx.fillStyle = '#e8f6ff';
    ctx.beginPath();
    ctx.ellipse(bx + bw / 2, by - 8, 34, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(bx + bw / 2 - 14, by - 18);
    ctx.quadraticCurveTo(bx + bw / 2 - 22, by - 34, bx + bw / 2 - 12, by - 44);
    ctx.moveTo(bx + bw / 2 + 10, by - 18);
    ctx.quadraticCurveTo(bx + bw / 2 + 18, by - 34, bx + bw / 2 + 8, by - 44);
    ctx.stroke();
    ctx.fillStyle = '#ffd23f';
    ctx.fillRect(bx + bw - 26, by + 14, 14, bh - 40);
  } else {
    // Juice bar: umbrella + fruit.
    ctx.fillStyle = def.roof;
    ctx.beginPath();
    ctx.arc(bx + bw / 2, by + 6, 44, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f4a259';
    ctx.beginPath();
    ctx.arc(bx + 52, by + bh - 52, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f25c54';
    ctx.beginPath();
    ctx.arc(bx + bw - 52, by + bh - 52, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7fb069';
    ctx.beginPath();
    ctx.arc(bx + bw / 2, by + bh - 52, 13, 0, Math.PI * 2);
    ctx.fill();
  }
  // Name plate.
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, bx + 8, by + bh - 28, bw - 16, 22, 6);
  ctx.fill();
  text(ctx, `${def.name} · Lv${building.level}`, bx + bw / 2, by + bh - 12, 13, '#ffffff', 'center');
  // Level stars + staff dots.
  for (let i = 0; i < building.level; i += 1) {
    text(ctx, '★', bx + 12 + i * 18, y + 22, 15, '#ffd23f');
  }
  for (let i = 0; i < building.staff; i += 1) {
    ctx.fillStyle = '#2a9d8f';
    ctx.beginPath();
    ctx.arc(bx + bw - 14 - i * 20, y + 16, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 9px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('S', bx + bw - 14 - i * 20, y + 19);
  }
}

function drawCustomer(ctx, c, time) {
  const bob = Math.sin(time * 10 + c.id) * 1.5;
  ctx.fillStyle = c.color;
  ctx.beginPath();
  ctx.arc(c.x, c.y - 8 + bob, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f1c27d';
  ctx.beginPath();
  ctx.arc(c.x, c.y - 20 + bob, 6, 0, Math.PI * 2);
  ctx.fill();
  if (c.state === 'served') {
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.arc(c.x + 12, c.y - 24, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a6d00';
    ctx.font = '700 8px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('$', c.x + 12, c.y - 21);
  }
  if (c.state === 'queue' && c.wait > c.patience * 0.6) {
    text(ctx, '!', c.x, c.y - 30, 14, '#e63946', 'center');
  }
}

function drawSlots(ctx, state, time) {
  for (let i = 0; i < SLOTS.length; i += 1) {
    const slot = SLOTS[i];
    const building = state.slots[i];
    const selected = state.selectedSlot === i;
    const hover = state.hoverSlot === i;
    ctx.fillStyle = selected ? 'rgba(255, 210, 63, 0.35)' : 'rgba(255,255,255,0.22)';
    roundRect(ctx, slot.x, slot.y, slot.width, slot.height, 12);
    ctx.fill();
    ctx.strokeStyle = selected ? '#ffd23f' : hover ? '#ffffff' : 'rgba(255,255,255,0.65)';
    ctx.lineWidth = selected ? 3 : 2;
    ctx.setLineDash(building ? [] : [8, 6]);
    roundRect(ctx, slot.x, slot.y, slot.width, slot.height, 12);
    ctx.stroke();
    ctx.setLineDash([]);
    if (!building) {
      text(ctx, '+ BUILD', slot.x + slot.width / 2, slot.y + slot.height / 2 - 6, 20, '#ffffff', 'center');
      text(ctx, 'empty plot · from $120', slot.x + slot.width / 2, slot.y + slot.height / 2 + 18, 12, '#fff8e1', 'center');
    } else {
      drawBuilding(ctx, slot, building);
    }
  }
  for (const c of state.customers) drawCustomer(ctx, c, time);
  for (const coin of state.coins) {
    ctx.globalAlpha = Math.max(0, coin.life / coin.max);
    text(ctx, coin.text, coin.x, coin.y, 18, '#ffd23f', 'center');
    ctx.globalAlpha = 1;
  }
}

function drawHud(ctx, state) {
  ctx.fillStyle = '#2c3e50';
  ctx.fillRect(0, 0, VIEW.width, 60);
  ctx.fillStyle = '#ffd23f';
  ctx.fillRect(0, 60, VIEW.width, 3);
  text(ctx, money(state.money), 20, 38, 28, state.money < 0 ? '#ff6b6b' : '#ffd23f');
  text(ctx, `DAY ${state.day}/${MAX_DAY}`, 190, 30, 20, '#ffffff');
  const dayFrac = state.dayTime / DAY_SECONDS;
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, 190, 38, 130, 8, 4);
  ctx.fill();
  ctx.fillStyle = '#7fb069';
  roundRect(ctx, 190, 38, 130 * Math.min(1, dayFrac), 8, 4);
  ctx.fill();
  const w = WEATHERS[state.weather];
  text(ctx, `${w.icon} ${w.label}`, 350, 38, 18, '#ffffff');
  if (state.event) text(ctx, state.event.label, 480, 38, 15, '#f4a259');
  // Goal bar.
  const goalX = 700;
  text(ctx, `GOAL ${money(GOAL_NET_WORTH)}`, goalX, 24, 12, '#aeb6bf');
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, goalX, 30, 300, 12, 6);
  ctx.fill();
  ctx.fillStyle = '#2a9d8f';
  roundRect(ctx, goalX, 30, 300 * goalProgress(state), 12, 6);
  ctx.fill();
  text(ctx, money(netWorth(state)), goalX + 304, 42, 13, '#ffffff');
  for (const b of hudButtons()) {
    const active = (b.id === 'speed:0' && state.paused) ||
      (b.id === 'speed:1' && !state.paused && state.speed === 1) ||
      (b.id === 'speed:2' && !state.paused && state.speed === 2) ||
      (b.id === 'mute' && state.muted);
    ctx.fillStyle = active ? '#ffd23f' : 'rgba(255,255,255,0.18)';
    roundRect(ctx, b.x, b.y, b.width, b.height, 8);
    ctx.fill();
    const label = { 'speed:0': '❚❚', 'speed:1': '1×', 'speed:2': '2×', mute: state.muted ? '✕' : '♪' }[b.id];
    text(ctx, label, b.x + b.width / 2, b.y + 25, 16, active ? '#2c3e50' : '#ffffff', 'center');
  }
}
function drawLog(ctx, state) {
  ctx.fillStyle = 'rgba(44, 62, 80, 0.75)';
  roundRect(ctx, 36, 466, 800, 78, 10);
  ctx.fill();
  state.log.slice(-3).forEach((line, i) => {
    text(ctx, line, 52, 492 + i * 22, 14, i === state.log.length - 1 ? '#ffffff' : '#bdc3c7');
  });
}

function drawBuildPanel(ctx, state) {
  ctx.fillStyle = 'rgba(44, 62, 80, 0.96)';
  roundRect(ctx, PANEL.x, PANEL.y, PANEL.width, PANEL.height, 14);
  ctx.fill();
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 2;
  roundRect(ctx, PANEL.x, PANEL.y, PANEL.width, PANEL.height, 14);
  ctx.stroke();
  const slot = state.slots[state.selectedSlot];
  text(ctx, '✕', PANEL.x + PANEL.width - 28, PANEL.y + 34, 18, '#ffffff', 'center');
  if (!slot) {
    text(ctx, `BUILD ON PLOT ${state.selectedSlot + 1}`, PANEL.x + 16, PANEL.y + 34, 18, '#ffd23f');
    text(ctx, 'Pick a stall — customers do the rest.', PANEL.x + 16, PANEL.y + 54, 12, '#bdc3c7');
    BUILDING_ORDER.forEach((key, i) => {
      const def = BUILDING_TYPES[key];
      const y = PANEL.y + 62 + i * 78;
      const afford = state.money >= def.cost;
      ctx.fillStyle = afford ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.05)';
      roundRect(ctx, PANEL.x + 14, y, PANEL.width - 28, 70, 10);
      ctx.fill();
      ctx.fillStyle = def.roof;
      ctx.fillRect(PANEL.x + 26, y + 12, 14, 46);
      text(ctx, `${i + 1} · ${def.name}`, PANEL.x + 52, y + 26, 16, '#ffffff');
      text(ctx, def.tag, PANEL.x + 52, y + 46, 12, '#bdc3c7');
      text(ctx, money(def.cost), PANEL.x + PANEL.width - 28, y + 26, 18, afford ? '#ffd23f' : '#ff6b6b', 'right');
      text(ctx, `$${def.price}/sale · ${def.service}s · seats ${def.capacity}`, PANEL.x + PANEL.width - 28, y + 46, 11, '#aeb6bf', 'right');
    });
    text(ctx, 'Keys 1–4 build, Esc closes.', PANEL.x + 16, PANEL.y + PANEL.height - 12, 12, '#7f8c8d');
    return;
  }
  const def = BUILDING_TYPES[slot.type];
  text(ctx, def.name.toUpperCase(), PANEL.x + 16, PANEL.y + 34, 18, '#ffd23f');
  text(ctx, `Plot ${state.selectedSlot + 1} · ${def.tag}`, PANEL.x + 16, PANEL.y + 54, 12, '#bdc3c7');
  const rows = [
    ['Level', `${slot.level} / ${MAX_LEVEL}`],
    ['Staff', `${slot.staff} / ${MAX_STAFF}  (faster service)`],
    ['Customers served', `${slot.served}`],
    ['Earned here', money(slot.earned)],
    ['Price per sale', money(sellPrice(slot, state.event))],
    ['Bills/day', money(slot.staff * WAGE_PER_STAFF + slot.level * UPKEEP_PER_LEVEL)],
  ];
  rows.forEach(([k, v], i) => {
    text(ctx, k, PANEL.x + 16, PANEL.y + 92 + i * 24, 14, '#bdc3c7');
    text(ctx, v, PANEL.x + PANEL.width - 16, PANEL.y + 92 + i * 24, 14, '#ffffff', 'right');
  });
  const up = upgradeCost(slot);
  const upLabel = up === null ? 'MAX LEVEL' : `UPGRADE ${money(up)}`;
  ctx.fillStyle = up !== null && state.money >= up ? '#2a9d8f' : 'rgba(255,255,255,0.15)';
  roundRect(ctx, PANEL.x + 14, PANEL.y + 218, 168, 44, 8);
  ctx.fill();
  text(ctx, upLabel, PANEL.x + 98, PANEL.y + 246, 14, '#ffffff', 'center');
  ctx.fillStyle = state.money >= hireCost() && slot.staff < MAX_STAFF ? '#2a9d8f' : 'rgba(255,255,255,0.15)';
  roundRect(ctx, PANEL.x + 190, PANEL.y + 218, 168, 44, 8);
  ctx.fill();
  const hireLabel = slot.staff >= MAX_STAFF ? 'FULL STAFF' : `HIRE STAFF ${money(hireCost())}`;
  text(ctx, hireLabel, PANEL.x + 274, PANEL.y + 246, 14, '#ffffff', 'center');
  ctx.fillStyle = '#c1440e';
  roundRect(ctx, PANEL.x + 14, PANEL.y + 272, 344, 44, 8);
  ctx.fill();
  text(ctx, `SELL FOR ${money(sellValue(slot))}`, PANEL.x + 186, PANEL.y + 300, 14, '#ffffff', 'center');
  text(ctx, 'Upgrades raise price · staff speed up service.', PANEL.x + 16, PANEL.y + PANEL.height - 12, 12, '#7f8c8d');
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(20, 30, 45, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = 'rgba(44, 62, 80, 0.92)';
  roundRect(ctx, 240, 120, 800, 440, 20);
  ctx.fill();
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 3;
  roundRect(ctx, 240, 120, 800, 440, 20);
  ctx.stroke();
  text(ctx, 'WARUNG KOPI', 640, 210, 64, '#ffd23f', 'center');
  text(ctx, 'TYCOON', 640, 272, 64, '#ffffff', 'center');
  text(ctx, 'Sunrise Street Coffee — build stalls, serve crowds, beat the ledger.', 640, 312, 17, '#f4a259', 'center');
  text(ctx, '8 plots · 4 stall types · 30 days · goal $5,000 net worth', 640, 344, 15, '#bdc3c7', 'center');
  text(ctx, 'Click a plot to build · Click a stall to upgrade & hire · Space pauses', 640, 372, 14, '#bdc3c7', 'center');
  ctx.fillStyle = '#ffd23f';
  roundRect(ctx, 490, 400, 300, 56, 12);
  ctx.fill();
  text(ctx, 'PRESS ENTER TO START', 640, 436, 20, '#2c3e50', 'center');
  if (state.best > 0) text(ctx, `Best net worth so far: ${money(state.best)}`, 640, 500, 15, '#7fb069', 'center');
  text(ctx, 'A make.fun bounty entry · original game, art & sounds', 640, 536, 12, '#7f8c8d', 'center');
}

function drawProfit(ctx, state) {
  ctx.fillStyle = 'rgba(20, 30, 45, 0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = 'rgba(44, 62, 80, 0.95)';
  roundRect(ctx, 290, 80, 700, 540, 20);
  ctx.fill();
  ctx.strokeStyle = state.won ? '#7fb069' : '#e63946';
  ctx.lineWidth = 3;
  roundRect(ctx, 290, 80, 700, 540, 20);
  ctx.stroke();
  const headline = state.bankrupt ? 'BANKRUPT!' : state.won ? 'STREET LEGEND!' : 'DAY 30 — THE LEDGER CLOSES';
  text(ctx, headline, 640, 150, 40, state.won ? '#7fb069' : state.bankrupt ? '#ff6b6b' : '#ffd23f', 'center');
  const rank = RANKS.find((r) => netWorth(state) >= r.min);
  text(ctx, `Rank: ${rank ? rank.title : 'First Timer'}`, 640, 188, 18, '#ffffff', 'center');
  const l = state.ledger;
  const rows = [
    ['Sales earned', money(l.earned)],
    ['Builds', `-${money(l.buildSpent + l.upgradeSpent + l.hireSpent)}`],
    ['Wages', `-${money(l.wages)}`],
    ['Rent', `-${money(l.rent)}`],
    ['Upkeep', `-${money(l.upkeep)}`],
    ['NET PROFIT', money(profitOf(state))],
    ['Final net worth', money(netWorth(state))],
    ['Goal', money(GOAL_NET_WORTH)],
    ['Customers served', `${state.servedTotal}`],
    ['Days played', `${Math.min(state.day, MAX_DAY)} / ${MAX_DAY}`],
  ];
  rows.forEach(([k, v], i) => {
    const y = 226 + i * 30;
    const strong = i >= 5;
    text(ctx, k, 330, y, strong ? 17 : 15, strong ? '#ffd23f' : '#bdc3c7');
    text(ctx, v, 950, y, strong ? 17 : 15, strong ? '#ffd23f' : '#ffffff', 'right');
    if (i === 4 || i === 7) {
      ctx.strokeStyle = 'rgba(255,255,255,0.2)';
      ctx.beginPath();
      ctx.moveTo(330, y + 10);
      ctx.lineTo(950, y + 10);
      ctx.stroke();
    }
  });
  text(ctx, state.won
    ? 'You beat the $5,000 goal — Sunrise Street is yours.'
    : state.bankrupt
      ? 'The bills outran the sales. Try a cheaper mix next run.'
      : 'Under the goal this time — cheaper stalls, more staff, faster turns.',
  640, 556, 14, '#bdc3c7', 'center');
  text(ctx, 'Press R to play again', 640, 592, 16, '#ffd23f', 'center');
}

export function draw(ctx, state, time) {
  drawSky(ctx, state);
  if (state.screen === SCREEN_TITLE) {
    drawSlots(ctx, state, time);
    drawTitle(ctx, state);
    return;
  }
  drawSlots(ctx, state, time);
  drawLog(ctx, state);
  drawHud(ctx, state);
  if (state.selectedSlot !== null) drawBuildPanel(ctx, state);
  if (state.screen === SCREEN_PROFIT) drawProfit(ctx, state);
}
