// Full screens: the cinematic title, the dockside refit choice and the
// end-of-expedition report. The title paints its own composed scene with
// the game's planet and ship painters: a ringed gas giant, the hero ship
// under thrust and a mission brief a new pilot can read at a glance.

import { VIEW_W, VIEW_H, drawBackdrop, drawVignette } from './backdrop.js';
import { paintBody, paintHomeStation } from './planetArt.js';
import { paintShipHull } from './render.js';
import { panel, wrapText } from './hud.js';
import { stormTimeLeft } from './world.js';
import { formatClock } from './rng.js';

export function drawTitleScreen(ctx, state) {
  const cam = { x: state.ship.x - 400, y: state.ship.y - 300 };
  drawBackdrop(ctx, state, cam);
  drawTitleScene(ctx, state);
  drawVignette(ctx, false);

  // Briefing panel.
  const px = 56, pw = 600;
  ctx.fillStyle = 'rgba(4,7,18,0.72)';
  ctx.strokeStyle = 'rgba(124,170,255,0.4)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(px, 64, pw, 592, 16);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'left';
  const titleGrad = ctx.createLinearGradient(px + 36, 0, px + pw - 36, 0);
  titleGrad.addColorStop(0, '#ffffff');
  titleGrad.addColorStop(0.55, '#aee9ff');
  titleGrad.addColorStop(1, '#ffd66e');
  ctx.fillStyle = titleGrad;
  ctx.font = 'bold 76px system-ui, sans-serif';
  ctx.fillText('DRIFT ATLAS', px + 36, 158);
  ctx.fillStyle = '#7cdcff';
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillText('Chart fourteen worlds. Bank the data. Outrun the storm.', px + 38, 192);

  const objectives = [
    { icon: '◎', color: '#7cdcff', head: 'SCAN AND CHART', body: 'SPACE fires a scan pulse that names what is out there. Hold E beside a world to chart it and stream its data aboard.' },
    { icon: '◆', color: '#ffd66e', head: 'FUEL IS THE REAL MAP', body: 'Every leg is priced before you commit. Scoop gas giants, trade at cache buoys, patch up on ice, and come home to refit.' },
    { icon: '▲', color: '#ff8b96', head: 'BEAT THE ION STORM', body: 'The storm eats the chart from the east. Bank ' + state.target + ' data at home station before it arrives. Data still aboard is lost with the ship.' },
  ];
  let y = 228;
  for (const o of objectives) {
    ctx.fillStyle = o.color;
    ctx.font = 'bold 21px system-ui, sans-serif';
    ctx.fillText(o.icon, px + 38, y + 6);
    ctx.font = 'bold 15.5px system-ui, sans-serif';
    ctx.fillText(o.head, px + 70, y + 6);
    ctx.fillStyle = '#dfe8ff';
    ctx.font = '14px system-ui, sans-serif';
    const lines = wrapText(ctx, o.body, pw - 112);
    lines.forEach((line, i) => ctx.fillText(line, px + 70, y + 28 + i * 19));
    y += 34 + lines.length * 19 + 14;
  }

  const pulse = 0.72 + 0.28 * Math.sin(state.time * 3.4);
  ctx.fillStyle = 'rgba(58,42,4,' + pulse + ')';
  ctx.strokeStyle = '#ffd66e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(px + 36, y + 2, pw - 72, 48, 12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PRESS ENTER OR CLICK TO LAUNCH', px + pw / 2, y + 33);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#a9bde0';
  ctx.font = '13.5px system-ui, sans-serif';
  ctx.fillText('WASD thrust · Shift boost · X brake · SPACE scan · E chart/dock', px + 38, y + 78);
  ctx.fillText('C star chart · Click set course · P pause · M mute', px + 38, y + 100);
  ctx.fillStyle = '#5f74a0';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('Expedition ' + state.expedition + ' · chart seed ' + state.seed + ' · storm lands in ' + formatClock(stormTimeLeft(state.storm)), px + 38, y + 126);
}

// Composed title art: hero gas giant right, hero ship flying toward it,
// a small ice world and home station anchoring the corners.
function drawTitleScene(ctx, state) {
  const giant = state.world.bodies.find(b => b.kind === 'gas') || state.world.bodies[5];
  const hero = { ...giant, r: 148, scanned: true, charted: false, moons: 2 };
  paintBody(ctx, hero, 952, 300, state.time);
  const ice = state.world.bodies.find(b => b.kind === 'ice');
  if (ice) paintBody(ctx, { ...ice, r: 52, scanned: true }, 1150, 560, state.time);
  paintHomeStation(ctx, 738, 598, 40, state.time);
  // Ship under boost, trail streaming behind it.
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < 22; i++) {
    const t = i / 22;
    const x = 742 - t * 210;
    const y = 428 + t * 96 + Math.sin(t * 9 + state.time * 2) * 3;
    ctx.fillStyle = 'hsla(' + (i % 3 === 0 ? 28 : 199) + ', 95%, 66%, ' + (1 - t) * 0.5 + ')';
    ctx.beginPath();
    ctx.arc(x, y, 12 * (1 - t) + 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  paintShipHull(ctx, 768, 416, -0.42, true, true, state.time, 1.25);
  // Scan ring answering off the giant.
  ctx.save();
  ctx.strokeStyle = 'rgba(124,220,255,0.55)';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(768, 416, 190 + Math.sin(state.time * 1.6) * 10, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

const GLYPH_COLORS = { tank: '#ffb35c', scoop: '#7cdcff', dish: '#aee9ff', shield: '#6effaa', fins: '#ff7847', vault: '#ffd66e' };

function drawUpgradeGlyph(ctx, glyph, x, y, size, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 3;
  const s = size;
  if (glyph === 'tank') {
    ctx.beginPath();
    ctx.roundRect(-s * 0.42, -s * 0.6, s * 0.84, s * 1.2, 8);
    ctx.stroke();
    ctx.fillRect(-s * 0.42, s * 0.05, s * 0.84, s * 0.5);
    ctx.beginPath();
    ctx.moveTo(-s * 0.2, -s * 0.6);
    ctx.lineTo(-s * 0.2, -s * 0.82);
    ctx.lineTo(s * 0.2, -s * 0.82);
    ctx.lineTo(s * 0.2, -s * 0.6);
    ctx.stroke();
  } else if (glyph === 'scoop') {
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.55, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(Math.cos(a + 0.5) * s * 0.4, Math.sin(a + 0.5) * s * 0.4, Math.cos(a) * s * 0.52, Math.sin(a) * s * 0.52);
      ctx.stroke();
    }
  } else if (glyph === 'dish') {
    ctx.beginPath();
    ctx.arc(0, -s * 0.1, s * 0.6, Math.PI * 0.15, Math.PI * 0.85, true);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.1);
    ctx.lineTo(0, s * 0.55);
    ctx.moveTo(-s * 0.35, s * 0.72);
    ctx.lineTo(s * 0.35, s * 0.72);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -s * 0.32, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (glyph === 'shield') {
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.68);
    ctx.lineTo(s * 0.55, -s * 0.42);
    ctx.lineTo(s * 0.55, s * 0.08);
    ctx.quadraticCurveTo(s * 0.55, s * 0.55, 0, s * 0.74);
    ctx.quadraticCurveTo(-s * 0.55, s * 0.55, -s * 0.55, s * 0.08);
    ctx.lineTo(-s * 0.55, -s * 0.42);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-s * 0.22, 0);
    ctx.lineTo(-s * 0.05, s * 0.2);
    ctx.lineTo(s * 0.28, -s * 0.22);
    ctx.stroke();
  } else if (glyph === 'fins') {
    ctx.beginPath();
    ctx.moveTo(s * 0.5, 0);
    ctx.lineTo(-s * 0.1, -s * 0.16);
    ctx.lineTo(-s * 0.5, -s * 0.55);
    ctx.lineTo(-s * 0.42, 0);
    ctx.lineTo(-s * 0.5, s * 0.55);
    ctx.lineTo(-s * 0.1, s * 0.16);
    ctx.closePath();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.roundRect(-s * 0.55, -s * 0.5, s * 1.1, s, 7);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawDockScreen(ctx, state) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, 'rgba(4,10,8,0.55)');
  grad.addColorStop(1, 'rgba(4,6,16,0.78)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#6effaa';
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillText('DOCKED AT HOME STATION', VIEW_W / 2, 128);
  ctx.fillStyle = '#ffffff';
  ctx.font = '19px system-ui, sans-serif';
  ctx.fillText('Banked ' + state.tripBanked + ' data this trip · total ' + state.dataBanked + ' / ' + state.target + ' · tank refilled', VIEW_W / 2, 162);
  const bw = 520;
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath();
  ctx.roundRect(VIEW_W / 2 - bw / 2, 176, bw, 9, 5);
  ctx.fill();
  ctx.fillStyle = '#ffd66e';
  ctx.beginPath();
  ctx.roundRect(VIEW_W / 2 - bw / 2, 176, Math.max(6, bw * (state.dataBanked / state.target)), 9, 5);
  ctx.fill();
  ctx.fillStyle = '#a9bde0';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('The yard offers one refit. Pick with 1, 2, 3 or a click. The storm clock keeps running.', VIEW_W / 2, 212);
  if (!state.dockChoices) return;
  state.dockChoices.forEach((u, i) => {
    const x = 170 + i * 322, y = 248, w = 296, h = 250;
    const color = GLYPH_COLORS[u.glyph] || '#7cdcff';
    panel(ctx, x, y, w, h, 0.94);
    ctx.fillStyle = color;
    ctx.fillRect(x + 14, y + 12, w - 28, 4);
    drawUpgradeGlyph(ctx, u.glyph, x + w / 2, y + 74, 34, color);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 21px system-ui, sans-serif';
    ctx.fillText(u.name, x + w / 2, y + 138);
    ctx.fillStyle = '#dfe8ff';
    ctx.font = '14.5px system-ui, sans-serif';
    wrapText(ctx, u.text, w - 40).forEach((line, j) => ctx.fillText(line, x + w / 2, y + 162 + j * 20));
    ctx.fillStyle = color;
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText(u.stat(state), x + w / 2, y + 206);
    ctx.fillStyle = 'rgba(16,24,48,0.95)';
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x + w / 2 - 34, y + h - 40, 68, 26, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText('press ' + (i + 1), x + w / 2, y + h - 22);
  });
}

export function dockCardAt(x, y) {
  for (let i = 0; i < 3; i++) {
    const cx = 170 + i * 322, cy = 248;
    if (x >= cx && x <= cx + 296 && y >= cy && y <= cy + 250) return i;
  }
  return -1;
}

export function drawEndScreen(ctx, state) {
  const won = state.mode === 'win';
  ctx.fillStyle = won ? 'rgba(5,22,13,0.78)' : 'rgba(24,5,11,0.78)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? '#6effaa' : '#ff8b96';
  ctx.font = 'bold 58px system-ui, sans-serif';
  ctx.fillText(won ? 'CHART COMPLETE' : 'EXPEDITION LOST', VIEW_W / 2, 150);
  ctx.fillStyle = '#ffffff';
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText(state.endReason, VIEW_W / 2, 188);

  const px = 340, pw = 600, py = 216;
  panel(ctx, px, py, pw, 252, 0.94);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText('EXPEDITION REPORT', px + 26, py + 34);
  const rows = [
    ['Data banked', state.dataBanked + ' / ' + state.target],
    ['Data lost aboard', String(state.dataHeld)],
    ['Worlds charted', state.chartedCount + ' / 14'],
    ['Fuel remaining', Math.max(0, Math.ceil(state.fuel)) + ' / ' + state.mods.fuelMax],
    ['Hull remaining', Math.max(0, Math.ceil(state.hull)) + ' / ' + state.mods.hullMax],
    ['Storm margin', formatClock(stormTimeLeft(state.storm))],
    ['Expedition', String(state.expedition)],
  ];
  ctx.font = '14.5px system-ui, sans-serif';
  rows.forEach(([label, value], i) => {
    const y = py + 62 + i * 24;
    ctx.fillStyle = '#8fa5cc';
    ctx.fillText(label, px + 26, y);
    ctx.fillStyle = '#eef3ff';
    ctx.textAlign = 'right';
    ctx.fillText(value, px + pw - 26, y);
    ctx.textAlign = 'left';
  });
  const charted = state.world.bodies.filter(b => b.charted);
  ctx.fillStyle = '#8fa5cc';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('CHARTED WORLDS', px + 26, py + 62 + rows.length * 24 + 6);
  let cx = px + 26;
  let cy = py + 62 + rows.length * 24 + 16;
  ctx.font = 'bold 12.5px system-ui, sans-serif';
  for (const b of charted.slice(0, 10)) {
    const w = ctx.measureText(b.name).width + 18;
    if (cx + w > px + pw - 20) { cx = px + 26; cy += 26; }
    ctx.fillStyle = 'rgba(16,24,48,0.9)';
    ctx.strokeStyle = 'hsl(' + b.hue + ', 85%, 68%)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(cx, cy, w, 21, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(b.name, cx + 9, cy + 15);
    cx += w + 8;
  }
  if (!charted.length) {
    ctx.fillStyle = '#a9bde0';
    ctx.fillText('No worlds charted this time.', px + 26, cy + 15);
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd66e';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(won ? 'Press ENTER for a harder expedition · R to replay this chart' : 'Press R or ENTER to fly again', VIEW_W / 2, py + 252 + 52);
}
