// Everything the player reads while flying: chunky resource chips with
// big numbers, the discovery log, the star-chart minimap, the mission
// objective with fuel pricing, discovery banners and edge arrows that
// point at the next world, home and the storm.

import { VIEW_W, VIEW_H } from './backdrop.js';
import { HOME, WORLD_W, WORLD_H, stormTimeLeft } from './world.js';
import { nearestChartable } from './scan.js';
import { fuelEstimate, homeDistance } from './expedition.js';
import { clamp, formatClock } from './rng.js';

export const PANEL_X = 1004;
export const PANEL_W = 262;

export function drawHud(ctx, state, cam) {
  drawTopBar(ctx, state);
  drawLogPanel(ctx, state);
  drawMinimap(ctx, state);
  drawObjective(ctx, state);
  drawEdgeArrows(ctx, state, cam);
  if (state.banner) drawBanner(ctx, state);
  if (state.fuel < 20 || state.hull < 30) drawDangerChip(ctx, state);
}

export function panel(ctx, x, y, w, h, alpha) {
  ctx.fillStyle = 'rgba(7,11,26,' + (alpha ?? 0.86) + ')';
  ctx.strokeStyle = 'rgba(124,170,255,0.5)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 11);
  ctx.fill();
  ctx.stroke();
}

export function wrapText(ctx, text, maxW) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; }
    else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

function statChip(ctx, x, y, w, label, value, frac, color, danger) {
  ctx.fillStyle = 'rgba(16,24,48,0.9)';
  ctx.strokeStyle = danger ? '#ff5d6c' : 'rgba(124,170,255,0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, 46, 9);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#8fa5cc';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 10, y + 16);
  ctx.fillStyle = danger ? '#ff8b96' : '#ffffff';
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillText(value, x + 10, y + 38);
  const bw = w - 20;
  ctx.fillStyle = 'rgba(255,255,255,0.13)';
  ctx.beginPath();
  ctx.roundRect(x + 10, y + 41, bw, 0, 0);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x + 10, y + 40, Math.max(4, bw * clamp(frac, 0, 1)), 4, 2);
  ctx.fill();
}

function drawTopBar(ctx, state) {
  panel(ctx, 10, 8, VIEW_W - 20, 64);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.fillText('DRIFT ATLAS', 24, 34);
  ctx.fillStyle = '#8fa5cc';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('Expedition ' + state.expedition + ' · chart the east, beat the storm', 24, 54);

  statChip(ctx, 286, 13, 152, 'FUEL', Math.ceil(state.fuel) + ' / ' + state.mods.fuelMax,
    state.fuel / state.mods.fuelMax, state.fuel < 22 ? '#ff5d6c' : '#ffb35c', state.fuel < 22);
  statChip(ctx, 448, 13, 152, 'HULL', Math.ceil(state.hull) + ' / ' + state.mods.hullMax,
    state.hull / state.mods.hullMax, state.hull < 30 ? '#ff5d6c' : '#6effaa', state.hull < 30);

  // Data progress: banked toward target, with the aboard load called out.
  ctx.fillStyle = 'rgba(16,24,48,0.9)';
  ctx.strokeStyle = 'rgba(255,214,110,0.55)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(610, 13, 238, 46, 9);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillText('DATA BANKED', 620, 29);
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillText(state.dataBanked + ' / ' + state.target, 620, 51);
  const bw = 218;
  ctx.fillStyle = 'rgba(255,255,255,0.13)';
  ctx.beginPath();
  ctx.roundRect(620, 53, bw, 4, 2);
  ctx.fill();
  ctx.fillStyle = '#ffd66e';
  ctx.beginPath();
  ctx.roundRect(620, 53, Math.max(4, bw * clamp(state.dataBanked / state.target, 0, 1)), 4, 2);
  ctx.fill();
  if (state.dataHeld > 0) {
    const pulse = 0.75 + 0.25 * Math.sin(state.time * 4);
    ctx.fillStyle = 'rgba(58,42,4,' + pulse + ')';
    ctx.strokeStyle = '#ffd66e';
    ctx.beginPath();
    ctx.roundRect(724, 20, 114, 22, 11);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 12.5px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ABOARD +' + state.dataHeld, 781, 35);
    ctx.textAlign = 'left';
  }

  const left = stormTimeLeft(state.storm);
  ctx.textAlign = 'right';
  ctx.fillStyle = left < 45 ? '#ff5d6c' : '#ff9db0';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('STORM ' + formatClock(left), VIEW_W - 24, 38);
  ctx.fillStyle = '#8fa5cc';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('until it reaches home · charted ' + state.chartedCount + '/14', VIEW_W - 24, 56);
  ctx.textAlign = 'left';
}

const LOG_COLORS = { info: '#cfdaf5', scan: '#7cdcff', find: '#ffd66e', good: '#6effaa', warn: '#ff8b96' };

function drawLogPanel(ctx, state) {
  panel(ctx, PANEL_X, 80, PANEL_W, 296);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('DISCOVERY LOG', PANEL_X + 14, 104);
  ctx.fillStyle = '#7cdcff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(state.chartedCount + '/14 charted', PANEL_X + PANEL_W - 14, 104);
  ctx.strokeStyle = 'rgba(124,170,255,0.35)';
  ctx.beginPath();
  ctx.moveTo(PANEL_X + 14, 114);
  ctx.lineTo(PANEL_X + PANEL_W - 14, 114);
  ctx.stroke();
  const entries = state.log.slice(-7);
  let y = 136;
  for (const entry of entries) {
    const color = LOG_COLORS[entry.kind] || '#cfdaf5';
    ctx.fillStyle = color;
    ctx.fillRect(PANEL_X + 14, y - 11, 4, 30);
    ctx.font = 'bold 10.5px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(formatClock(entry.t), PANEL_X + 24, y);
    ctx.font = '13px system-ui, sans-serif';
    if (!entry._lines) entry._lines = wrapText(ctx, entry.text, PANEL_W - 44);
    const lines = entry._lines;
    let ly = y + 15;
    for (const line of lines.slice(0, 2)) {
      ctx.fillText(line, PANEL_X + 24, ly);
      ly += 15;
    }
    y = ly + 7;
    if (y > 362) break;
  }
}

export function drawMinimap(ctx, state) {
  const x0 = PANEL_X, y0 = 386, w = PANEL_W, h = 168;
  panel(ctx, x0, y0, w, h);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('STAR CHART', x0 + 14, y0 + 22);
  ctx.fillStyle = '#8fa5cc';
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('press C for full chart', x0 + w - 14, y0 + 22);
  const mx = x0 + 12, my = y0 + 32, mw = w - 24, mh = h - 48;
  ctx.fillStyle = '#0a1024';
  ctx.fillRect(mx, my, mw, mh);
  ctx.strokeStyle = 'rgba(124,170,255,0.18)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(mx + (mw / 4) * i, my);
    ctx.lineTo(mx + (mw / 4) * i, my + mh);
    ctx.stroke();
  }
  const px = v => mx + (v / WORLD_W) * mw;
  const py = v => my + (v / WORLD_H) * mh;
  const fx = px(Math.max(0, Math.min(WORLD_W, state.storm.frontX)));
  ctx.fillStyle = 'rgba(255,60,110,0.4)';
  ctx.fillRect(fx, my, mx + mw - fx, mh);
  ctx.strokeStyle = 'rgba(255,140,170,0.9)';
  ctx.beginPath();
  ctx.moveTo(fx, my);
  ctx.lineTo(fx, my + mh);
  ctx.stroke();
  // Route: ship to waypoint, and the priced leg home.
  ctx.strokeStyle = 'rgba(124,220,255,0.75)';
  ctx.setLineDash([4, 3]);
  ctx.beginPath();
  ctx.moveTo(px(state.ship.x), py(state.ship.y));
  if (state.waypoint) ctx.lineTo(px(state.waypoint.x), py(state.waypoint.y));
  ctx.lineTo(px(HOME.x), py(HOME.y));
  ctx.stroke();
  ctx.setLineDash([]);
  for (const b of state.world.bodies) {
    ctx.fillStyle = b.charted ? '#6effaa' : b.scanned ? 'hsl(' + b.hue + ', 85%, 65%)' : '#5a6a8c';
    ctx.beginPath();
    ctx.arc(px(b.x), py(b.y), b.charted ? 4.6 : 3.8, 0, Math.PI * 2);
    ctx.fill();
    if (b.charted) {
      ctx.strokeStyle = 'rgba(110,255,170,0.7)';
      ctx.beginPath();
      ctx.arc(px(b.x), py(b.y), 7, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.fillStyle = '#6effaa';
  ctx.fillRect(px(HOME.x) - 4.5, py(HOME.y) - 4.5, 9, 9);
  const sx = px(state.ship.x), sy = py(state.ship.y);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(sx + Math.cos(state.ship.angle) * 9, sy + Math.sin(state.ship.angle) * 9);
  ctx.lineTo(sx + Math.cos(state.ship.angle + 2.5) * 6.5, sy + Math.sin(state.ship.angle + 2.5) * 6.5);
  ctx.lineTo(sx + Math.cos(state.ship.angle - 2.5) * 6.5, sy + Math.sin(state.ship.angle - 2.5) * 6.5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#a9bde0';
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('■ home  ● charted  ● scanned  ● unknown', x0 + 14, y0 + h - 8);
}

function drawObjective(ctx, state) {
  panel(ctx, 10, VIEW_H - 66, VIEW_W - 20, 56);
  ctx.textAlign = 'left';
  let goal, detail;
  if (state.chartTarget && state.chartTarget.chartProgress > 0) {
    goal = 'Charting ' + state.chartTarget.name + ' — hold E (' + Math.round(state.chartTarget.chartProgress * 100) + '%)';
    detail = 'Stay in range. The beam streams its data aboard.';
  } else if (state.chartTarget) {
    goal = 'Hold E to chart ' + state.chartTarget.name;
    detail = 'Worth ~' + state.chartTarget.value + ' data · home is ' + homeDistance(state) + 'm (' + fuelEstimate(state, HOME.x, HOME.y) + ' fuel)';
  } else {
    const near = nearestChartable(state);
    if (near) {
      const leg = fuelEstimate(state, near.body.x, near.body.y);
      const home = fuelEstimate(state, HOME.x, HOME.y);
      goal = 'Next: ' + (near.body.scanned ? near.body.name : 'unidentified signal') + ' · ' + Math.round(near.d) + 'm';
      detail = 'Leg ~' + leg + ' fuel · trip home ~' + home + ' fuel · tank ' + Math.ceil(state.fuel) +
        (state.fuel < home + leg ? ' · TOO FAR: head home or find a depot' : ' · route is affordable');
    } else {
      goal = 'Every world charted. Take the data home.';
      detail = 'Home is ' + homeDistance(state) + 'm (' + fuelEstimate(state, HOME.x, HOME.y) + ' fuel).';
    }
  }
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText(goal, 24, VIEW_H - 40);
  ctx.fillStyle = '#a9bde0';
  ctx.font = '12.5px system-ui, sans-serif';
  ctx.fillText(detail + '   ·   WASD thrust · Shift boost · X brake · SPACE scan · E chart/dock · C chart · Click course · P pause', 24, VIEW_H - 19);
}

// Arrows pinned to the play-area edges pointing at off-screen goals.
function drawEdgeArrows(ctx, state, cam) {
  const targets = [];
  const near = nearestChartable(state);
  if (near) targets.push({ x: near.body.x, y: near.body.y, label: near.body.scanned ? near.body.name : 'SIGNAL', color: '#ffd66e', d: Math.round(near.d) });
  targets.push({ x: HOME.x, y: HOME.y, label: 'HOME', color: '#6effaa', d: homeDistance(state) });
  if (state.storm.frontX - state.ship.x < 1400) {
    targets.push({ x: state.storm.frontX, y: state.ship.y, label: 'STORM', color: '#ff8b96', d: Math.round(Math.max(0, state.storm.frontX - state.ship.x)) });
  }
  const left = 16, right = PANEL_X - 16, top = 84, bottom = VIEW_H - 80;
  for (const t of targets) {
    const sx = t.x - cam.x, sy = t.y - cam.y;
    if (sx > left && sx < right && sy > top && sy < bottom) continue;
    const ex = clamp(sx, left + 8, right - 8);
    const ey = clamp(sy, top + 8, bottom - 8);
    const angle = Math.atan2(sy - ey, sx - ex);
    ctx.save();
    ctx.translate(ex, ey);
    ctx.rotate(angle);
    ctx.fillStyle = t.color;
    ctx.beginPath();
    ctx.moveTo(12, 0);
    ctx.lineTo(-6, -7);
    ctx.lineTo(-6, 7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.font = 'bold 11.5px system-ui, sans-serif';
    const text = t.label + ' ' + t.d + 'm';
    const w = ctx.measureText(text).width + 12;
    const lx = clamp(ex - w / 2, left, right - w);
    const ly = clamp(ey + 14, top, bottom - 20);
    ctx.fillStyle = 'rgba(5,8,20,0.8)';
    ctx.strokeStyle = t.color;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(lx, ly, w, 19, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText(text, lx + w / 2, ly + 14);
  }
}

function drawBanner(ctx, state) {
  const b = state.banner;
  const a = b.t < 0.25 ? b.t / 0.25 : b.t > 3.0 ? Math.max(0, (3.6 - b.t) / 0.6) : 1;
  const slide = b.t < 0.25 ? (1 - b.t / 0.25) * -14 : 0;
  ctx.save();
  ctx.globalAlpha = a;
  const w = 560, x = 220, y = 84 + slide;
  ctx.fillStyle = 'rgba(7,11,26,0.88)';
  ctx.strokeStyle = '#ffd66e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, 78, 12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffd66e';
  ctx.fillRect(x, y + 8, 5, 62);
  ctx.textAlign = 'center';
  ctx.font = 'bold 27px system-ui, sans-serif';
  ctx.fillText(b.title, x + w / 2, y + 36);
  ctx.fillStyle = '#eef3ff';
  ctx.font = '14.5px system-ui, sans-serif';
  ctx.fillText(b.sub, x + w / 2, y + 60);
  ctx.restore();
}

function drawDangerChip(ctx, state) {
  const pulse = 0.6 + 0.4 * Math.sin(state.time * 6);
  const text = state.fuel < 20 ? '⚠ FUEL LOW — PRICE THE TRIP HOME' : '⚠ HULL CRITICAL — FIND ICE OR DOCK';
  ctx.save();
  ctx.font = 'bold 14px system-ui, sans-serif';
  const w = ctx.measureText(text).width + 26;
  ctx.fillStyle = 'rgba(60,6,14,' + (0.55 + pulse * 0.3) + ')';
  ctx.strokeStyle = '#ff5d6c';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(500 - w / 2, 168, w, 28, 14);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffd3de';
  ctx.textAlign = 'center';
  ctx.fillText(text, 500, 187);
  ctx.restore();
}
