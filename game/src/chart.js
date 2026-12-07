// The full star chart screen (press C): every world on one map with its
// name, kind and value, the route home priced in fuel, the storm front
// shaded in and a legend. Clicking a world sets the course marker.

import { VIEW_W, VIEW_H } from './backdrop.js';
import { HOME, WORLD_W, WORLD_H, BODY_KINDS, stormTimeLeft } from './world.js';
import { paintBody, paintHomeStation } from './planetArt.js';
import { fuelEstimate } from './expedition.js';
import { panel, wrapText } from './hud.js';
import { formatClock, clamp } from './rng.js';

export const CHART_MAP = { x: 44, y: 118, w: 820, h: 500 };

export function chartPoint(wx, wy) {
  return {
    x: CHART_MAP.x + (wx / WORLD_W) * CHART_MAP.w,
    y: CHART_MAP.y + (wy / WORLD_H) * CHART_MAP.h,
  };
}

export function chartToWorld(sx, sy) {
  return {
    x: clamp(((sx - CHART_MAP.x) / CHART_MAP.w) * WORLD_W, 0, WORLD_W),
    y: clamp(((sy - CHART_MAP.y) / CHART_MAP.h) * WORLD_H, 0, WORLD_H),
  };
}

export function bodyAtChartPoint(state, sx, sy) {
  let best = null, bestD = 30;
  for (const b of state.world.bodies) {
    const p = chartPoint(b.x, b.y);
    const d = Math.hypot(p.x - sx, p.y - sy);
    if (d < bestD) { bestD = d; best = b; }
  }
  return best;
}

export function drawChartScreen(ctx, state) {
  ctx.fillStyle = 'rgba(3,5,14,0.9)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, 24, 16, VIEW_W - 48, VIEW_H - 32, 0.96);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 27px system-ui, sans-serif';
  ctx.fillText('STAR CHART', 44, 56);
  ctx.fillStyle = '#8fa5cc';
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('Expedition ' + state.expedition + ' · ' + state.chartedCount + ' of 14 worlds charted · banked ' +
    state.dataBanked + ' / ' + state.target + ' data', 44, 80);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ff9db0';
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.fillText('STORM ' + formatClock(stormTimeLeft(state.storm)), VIEW_W - 44, 56);
  ctx.fillStyle = '#8fa5cc';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('C or ESC to close · click a world to set course', VIEW_W - 44, 80);

  drawChartMap(ctx, state);
  drawChartSide(ctx, state);
  drawChartLegend(ctx, state);
}

function drawChartMap(ctx, state) {
  const m = CHART_MAP;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(m.x, m.y, m.w, m.h, 10);
  ctx.clip();
  const bg = ctx.createLinearGradient(m.x, m.y, m.x + m.w, m.y + m.h);
  bg.addColorStop(0, '#081026');
  bg.addColorStop(0.6, '#0a1030');
  bg.addColorStop(1, '#12082a');
  ctx.fillStyle = bg;
  ctx.fillRect(m.x, m.y, m.w, m.h);
  // Nebula tints on the chart paper.
  for (const n of state.world.nebulae) {
    const p = chartPoint(n.x, n.y);
    const r = (n.r / WORLD_W) * m.w;
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
    g.addColorStop(0, 'hsla(' + n.hue + ', 85%, 58%, 0.16)');
    g.addColorStop(1, 'hsla(' + n.hue + ', 85%, 55%, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Grid.
  ctx.strokeStyle = 'rgba(124,170,255,0.13)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 8; i++) {
    ctx.beginPath();
    ctx.moveTo(m.x + (m.w / 8) * i, m.y);
    ctx.lineTo(m.x + (m.w / 8) * i, m.y + m.h);
    ctx.stroke();
  }
  for (let i = 1; i < 5; i++) {
    ctx.beginPath();
    ctx.moveTo(m.x, m.y + (m.h / 5) * i);
    ctx.lineTo(m.x + m.w, m.y + (m.h / 5) * i);
    ctx.stroke();
  }
  // Storm region.
  const fx = chartPoint(Math.max(0, Math.min(WORLD_W, state.storm.frontX)), 0).x;
  const sg = ctx.createLinearGradient(fx - 60, 0, m.x + m.w, 0);
  sg.addColorStop(0, 'rgba(255,60,110,0.05)');
  sg.addColorStop(0.3, 'rgba(255,60,110,0.32)');
  sg.addColorStop(1, 'rgba(150,20,75,0.55)');
  ctx.fillStyle = sg;
  ctx.fillRect(fx - 60, m.y, m.x + m.w - fx + 60, m.h);
  ctx.strokeStyle = 'rgba(255,150,185,0.95)';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  for (let y = m.y; y <= m.y + m.h; y += 18) {
    const wob = Math.sin(y * 0.06 + state.time * 3) * 6;
    if (y === m.y) ctx.moveTo(fx + wob, y); else ctx.lineTo(fx + wob, y);
  }
  ctx.stroke();
  ctx.fillStyle = '#ffd3de';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ION STORM', clamp(fx + 70, m.x + 70, m.x + m.w - 70), m.y + 24);

  // Route home and course line.
  const shipP = chartPoint(state.ship.x, state.ship.y);
  const homeP = chartPoint(HOME.x, HOME.y);
  ctx.strokeStyle = 'rgba(110,255,170,0.65)';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 5]);
  ctx.beginPath();
  ctx.moveTo(shipP.x, shipP.y);
  ctx.lineTo(homeP.x, homeP.y);
  ctx.stroke();
  if (state.waypoint) {
    const wp = chartPoint(state.waypoint.x, state.waypoint.y);
    ctx.strokeStyle = 'rgba(124,220,255,0.9)';
    ctx.beginPath();
    ctx.moveTo(shipP.x, shipP.y);
    ctx.lineTo(wp.x, wp.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = '#7cdcff';
    ctx.beginPath();
    ctx.arc(wp.x, wp.y, 9, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // Worlds as small painted planets with labels.
  for (const b of state.world.bodies) {
    const p = chartPoint(b.x, b.y);
    const mini = { ...b, r: Math.max(9, b.r * 0.24), moons: 0 };
    paintBody(ctx, mini, p.x, p.y, state.time);
    if (b.charted) {
      ctx.strokeStyle = 'rgba(110,255,170,0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, mini.r * 1.3 + 5, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  paintHomeStation(ctx, homeP.x, homeP.y, 15, state.time);
  // Ship marker.
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#22365e';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(shipP.x + Math.cos(state.ship.angle) * 13, shipP.y + Math.sin(state.ship.angle) * 13);
  ctx.lineTo(shipP.x + Math.cos(state.ship.angle + 2.5) * 9, shipP.y + Math.sin(state.ship.angle + 2.5) * 9);
  ctx.lineTo(shipP.x + Math.cos(state.ship.angle - 2.5) * 9, shipP.y + Math.sin(state.ship.angle - 2.5) * 9);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.strokeStyle = 'rgba(124,170,255,0.5)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(m.x, m.y, m.w, m.h, 10);
  ctx.stroke();

  drawChartLabels(ctx, state);
}

// Labels placed above or below each world, nudged apart so names never
// stack on top of each other.
function drawChartLabels(ctx, state) {
  const placed = [];
  const sorted = [...state.world.bodies].sort((a, b) => {
    const score = x => (x.charted ? 0 : x.scanned ? 1 : 2);
    return score(a) - score(b);
  });
  for (const b of sorted) {
    const p = chartPoint(b.x, b.y);
    const known = b.scanned || b.charted;
    const name = b.charted ? b.name + ' ✓' : known ? b.name : 'Signal';
    const sub = b.charted ? 'charted' : known ? BODY_KINDS[b.kind].label + ' · ' + b.value : 'unknown';
    ctx.font = 'bold 13.5px system-ui, sans-serif';
    const w = Math.max(ctx.measureText(name).width, ctx.measureText(sub).width) + 16;
    const h = 34;
    const candidates = [
      { x: p.x - w / 2, y: p.y - 52 },
      { x: p.x - w / 2, y: p.y + 20 },
      { x: p.x + 18, y: p.y - 17 },
      { x: p.x - w - 18, y: p.y - 17 },
      { x: p.x - w / 2, y: p.y - 88 },
      { x: p.x - w / 2, y: p.y + 56 },
      { x: p.x + 16, y: p.y - 54 },
      { x: p.x - w - 16, y: p.y - 54 },
      { x: p.x + 16, y: p.y + 22 },
      { x: p.x - w - 16, y: p.y + 22 },
      { x: p.x - w / 2 + 34, y: p.y - 52 },
      { x: p.x - w / 2 - 34, y: p.y + 20 },
    ];
    let spot = null;
    let bestOverlap = Infinity;
    for (const c of candidates) {
      const cx = clamp(c.x, CHART_MAP.x + 4, CHART_MAP.x + CHART_MAP.w - w - 4);
      const cy = clamp(c.y, CHART_MAP.y + 4, CHART_MAP.y + CHART_MAP.h - h - 4);
      let overlap = 0;
      for (const q of placed) {
        const ox = Math.min(cx + w, q.x + q.w) - Math.max(cx, q.x);
        const oy = Math.min(cy + h, q.y + q.h) - Math.max(cy, q.y);
        if (ox > 0 && oy > 0) overlap += ox * oy;
      }
      if (overlap < bestOverlap) { bestOverlap = overlap; spot = { x: cx, y: cy }; }
      if (overlap === 0) break;
    }
    placed.push({ x: spot.x, y: spot.y, w, h });
    const color = b.charted ? '#6effaa' : known ? 'hsl(' + b.hue + ', 85%, 72%)' : '#8fa5cc';
    ctx.fillStyle = 'rgba(5,8,20,0.82)';
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.roundRect(spot.x, spot.y, w, h, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.fillRect(spot.x, spot.y + 4, 3.5, h - 8);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13.5px system-ui, sans-serif';
    ctx.fillText(name, spot.x + w / 2 + 2, spot.y + 15);
    ctx.fillStyle = 'rgba(216,228,255,0.92)';
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText(sub, spot.x + w / 2 + 2, spot.y + 29);
  }
  const homeP = chartPoint(HOME.x, HOME.y);
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = '#6effaa';
  ctx.textAlign = 'center';
  ctx.fillText('HOME', homeP.x, homeP.y + 34);
  const shipP = chartPoint(state.ship.x, state.ship.y);
  ctx.font = 'bold 12px system-ui, sans-serif';
  const youW = ctx.measureText('YOU').width + 12;
  ctx.fillStyle = 'rgba(5,8,20,0.85)';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(shipP.x - youW / 2, shipP.y + 16, youW, 18, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.fillText('YOU', shipP.x, shipP.y + 29);
}

function drawChartSide(ctx, state) {
  const x = 892, w = 344;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText('ROUTE PLANNER', x, 140);
  ctx.fillStyle = '#8fa5cc';
  ctx.font = '12.5px system-ui, sans-serif';
  ctx.fillText('Nearest uncharted worlds, priced from your ship.', x, 160);

  const uncharted = state.world.bodies
    .filter(b => !b.charted)
    .map(b => ({ b, d: Math.hypot(b.x - state.ship.x, b.y - state.ship.y) }))
    .sort((a, b2) => a.d - b2.d)
    .slice(0, 4);
  let y = 176;
  for (const { b, d } of uncharted) {
    const leg = fuelEstimate(state, b.x, b.y);
    const homeFromThere = Math.round(Math.hypot(b.x - HOME.x, b.y - HOME.y) * 0.016 * (state.mods.fuelRate / 3.4) + Math.hypot(b.x - HOME.x, b.y - HOME.y) / 900);
    const affordable = state.fuel >= leg + homeFromThere;
    ctx.fillStyle = 'rgba(16,24,48,0.9)';
    ctx.strokeStyle = affordable ? 'rgba(124,170,255,0.5)' : 'rgba(255,93,108,0.65)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(x, y, w, 66, 9);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = b.scanned ? 'hsl(' + b.hue + ', 85%, 65%)' : '#5a6a8c';
    ctx.beginPath();
    ctx.arc(x + 20, y + 22, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15.5px system-ui, sans-serif';
    ctx.fillText(b.scanned ? b.name : 'Unidentified signal', x + 38, y + 27);
    ctx.fillStyle = '#a9bde0';
    ctx.font = '12.5px system-ui, sans-serif';
    ctx.fillText((b.scanned ? BODY_KINDS[b.kind].label + ' · ~' + b.value + ' data' : 'scan to identify') + ' · ' + Math.round(d) + 'm', x + 38, y + 46);
    ctx.fillStyle = affordable ? '#6effaa' : '#ff8b96';
    ctx.font = 'bold 12.5px system-ui, sans-serif';
    ctx.fillText('leg ' + leg + ' fuel · then home ' + homeFromThere + (affordable ? ' · affordable' : ' · TOO FAR'), x + 38, y + 61);
    y += 76;
  }

  y += 6;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('SHIP', x, y);
  y += 8;
  const rows = [
    ['Fuel', Math.ceil(state.fuel) + ' / ' + state.mods.fuelMax],
    ['Hull', Math.ceil(state.hull) + ' / ' + state.mods.hullMax],
    ['Data aboard', '+' + state.dataHeld + ' (bank at home)'],
    ['Data banked', state.dataBanked + ' / ' + state.target],
    ['Trip home', fuelEstimate(state, HOME.x, HOME.y) + ' fuel'],
  ];
  ctx.font = '13px system-ui, sans-serif';
  for (const [label, value] of rows) {
    y += 20;
    ctx.fillStyle = '#8fa5cc';
    ctx.fillText(label, x, y);
    ctx.fillStyle = '#eef3ff';
    ctx.textAlign = 'right';
    ctx.fillText(value, x + w, y);
    ctx.textAlign = 'left';
  }
}

function drawChartLegend(ctx, state) {
  const kinds = Object.entries(BODY_KINDS);
  let x = 44;
  const y = VIEW_H - 44;
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  for (const [, kind] of kinds) {
    ctx.fillStyle = 'hsl(' + kind.hue + ', 85%, 65%)';
    ctx.beginPath();
    ctx.arc(x + 6, y - 4, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#cfdaf5';
    ctx.fillText(kind.label, x + 17, y);
    x += ctx.measureText(kind.label).width + 44;
  }
  ctx.fillStyle = '#8fa5cc';
  ctx.fillText('Green ring: charted · dashed green: route home · cyan: course marker', 44, y + 22);
}
