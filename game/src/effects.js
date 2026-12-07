// Action effects: the scan pulse and its contact pings, the charting beam,
// discovery bursts, floating reward text, engine particles and the ion
// storm wall with its lightning. These are the moments that sell speed,
// danger and discovery in a single frame.

import { makeRng, clamp } from './rng.js';
import { VIEW_W, VIEW_H } from './backdrop.js';
import { visualRadius } from './planetArt.js';

export function drawCourseLine(ctx, state, cam) {
  const ship = state.ship;
  const sx = ship.x - cam.x, sy = ship.y - cam.y;
  if (state.waypoint) {
    const wx = state.waypoint.x - cam.x, wy = state.waypoint.y - cam.y;
    ctx.save();
    ctx.strokeStyle = 'rgba(124,220,255,0.8)';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([10, 8]);
    ctx.lineDashOffset = -state.time * 26;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(wx, wy);
    ctx.stroke();
    ctx.setLineDash([]);
    const pulse = 1 + Math.sin(state.time * 4) * 0.15;
    ctx.strokeStyle = '#7cdcff';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(wx, wy, 13 * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(wx - 20, wy); ctx.lineTo(wx - 7, wy);
    ctx.moveTo(wx + 7, wy); ctx.lineTo(wx + 20, wy);
    ctx.moveTo(wx, wy - 20); ctx.lineTo(wx, wy - 7);
    ctx.moveTo(wx, wy + 7); ctx.lineTo(wx, wy + 20);
    ctx.stroke();
    ctx.restore();
  }
}

export function drawScanPulse(ctx, state, cam) {
  if (!state.scan.active) return;
  const x = state.ship.x - cam.x, y = state.ship.y - cam.y;
  const r = state.scan.r;
  ctx.save();
  ctx.strokeStyle = 'rgba(124,220,255,0.3)';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(160,235,255,0.95)';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(124,220,255,0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.72, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, r * 0.44, 0, Math.PI * 2);
  ctx.stroke();
  // Rotating sweep wedge inside the pulse.
  const a = state.time * 2.6;
  const wedge = ctx.createRadialGradient(x, y, 0, x, y, r);
  wedge.addColorStop(0, 'rgba(124,220,255,0)');
  wedge.addColorStop(1, 'rgba(124,220,255,0.20)');
  ctx.fillStyle = wedge;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.arc(x, y, r, a, a + 0.7);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawChartBeam(ctx, state, cam) {
  const b = state.chartTarget;
  if (!b) return;
  const sx = state.ship.x - cam.x, sy = state.ship.y - cam.y;
  const bx = b.x - cam.x, by = b.y - cam.y;
  const progress = clamp(b.chartProgress, 0, 1);
  ctx.save();
  // Target bracket.
  ctx.strokeStyle = 'rgba(255,214,110,0.9)';
  ctx.lineWidth = 2.6;
  const rr = visualRadius(b) + 16;
  ctx.beginPath();
  ctx.arc(bx, by, rr, 0, Math.PI * 2);
  ctx.stroke();
  // Progress ring with a percentage readout.
  ctx.strokeStyle = '#ffd66e';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(bx, by, rr + 8, -Math.PI / 2, -Math.PI / 2 + progress * Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(4,6,16,0.85)';
  ctx.strokeText('CHARTING ' + Math.round(progress * 100) + '%', bx, by + rr + 36);
  ctx.fillText('CHARTING ' + Math.round(progress * 100) + '%', bx, by + rr + 36);
  // Data beam streaming from the world to the ship.
  if (progress > 0) {
    ctx.strokeStyle = 'rgba(255,214,110,0.85)';
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 9]);
    ctx.lineDashOffset = state.time * 60;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(sx, sy);
    ctx.stroke();
    ctx.setLineDash([]);
    for (let i = 0; i < 5; i++) {
      const t = (state.time * 0.9 + i / 5) % 1;
      const px = bx + (sx - bx) * t, py = by + (sy - by) * t;
      ctx.fillStyle = 'rgba(255,233,168,0.95)';
      ctx.beginPath();
      ctx.arc(px, py, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawBursts(ctx, state, cam) {
  for (const b of state.bursts) {
    const x = b.x - cam.x, y = b.y - cam.y;
    const t = b.t / 1.8;
    ctx.save();
    ctx.strokeStyle = 'hsla(' + b.hue + ', 92%, 72%, ' + (1 - t) + ')';
    ctx.lineWidth = 5 * (1 - t) + 1;
    ctx.beginPath();
    ctx.arc(x, y, 34 + b.t * 150, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,' + (1 - t) * 0.8 + ')';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 20 + b.t * 105, 0, Math.PI * 2);
    ctx.stroke();
    const rng = makeRng(1000 + Math.floor(b.x));
    for (let i = 0; i < 22; i++) {
      const a = rng() * Math.PI * 2;
      const sp = 60 + rng() * 190;
      const px = x + Math.cos(a) * sp * b.t;
      const py = y + Math.sin(a) * sp * b.t;
      ctx.fillStyle = 'hsla(' + b.hue + ', 95%, ' + (65 + rng() * 20) + '%, ' + (1 - t) + ')';
      ctx.beginPath();
      ctx.arc(px, py, 3.4 * (1 - t) + 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

export function drawPings(ctx, state, cam) {
  for (const p of state.pings) {
    const x = p.x - cam.x, y = p.y - cam.y;
    const t = p.t / 1.6;
    ctx.save();
    ctx.strokeStyle = 'rgba(124,220,255,' + (1 - t) + ')';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, 26 + p.t * 110, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,' + (1 - t) * 0.7 + ')';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(x, y, 14 + p.t * 70, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

export function drawParticles(ctx, state, cam) {
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (const p of state.particles) {
    const a = 1 - p.t / p.life;
    ctx.fillStyle = 'hsla(' + p.hue + ', 95%, 66%, ' + a * 0.8 + ')';
    ctx.beginPath();
    ctx.arc(p.x - cam.x, p.y - cam.y, 3.6 * a + 0.7, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const p of state.sparks) {
    const a = 1 - p.t / p.life;
    ctx.fillStyle = 'hsla(' + p.hue + ', 98%, 74%, ' + a + ')';
    ctx.beginPath();
    ctx.arc(p.x - cam.x, p.y - cam.y, 2.4 * a + 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawFloaters(ctx, state, cam) {
  ctx.save();
  ctx.textAlign = 'center';
  for (const f of state.floaters) {
    const x = f.x - cam.x, y = f.y - cam.y;
    if (x < -120 || y < -60 || x > VIEW_W + 120 || y > VIEW_H + 60) continue;
    const fadeIn = clamp(f.t / 0.18, 0, 1);
    const fadeOut = clamp((f.life - f.t) / 0.5, 0, 1);
    ctx.globalAlpha = Math.min(fadeIn, fadeOut);
    ctx.font = 'bold ' + f.size + 'px system-ui, sans-serif';
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(4,6,16,0.85)';
    ctx.strokeText(f.text, x, y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, x, y);
  }
  ctx.restore();
}

// The ion storm: a magenta wall with a wobbling lit edge, sheet lightning
// and debris streaming west. Off-screen it still glows at the east edge.
export function drawStormWall(ctx, state, cam) {
  const fx = state.storm.frontX - cam.x;
  ctx.save();
  if (fx > VIEW_W + 60) {
    const g = ctx.createLinearGradient(VIEW_W - 190, 0, VIEW_W, 0);
    g.addColorStop(0, 'rgba(255,60,110,0)');
    g.addColorStop(1, 'rgba(255,60,110,0.34)');
    ctx.fillStyle = g;
    ctx.fillRect(VIEW_W - 190, 0, 190, VIEW_H);
    ctx.restore();
    return;
  }
  const g = ctx.createLinearGradient(fx - 200, 0, fx + 260, 0);
  g.addColorStop(0, 'rgba(255,60,110,0)');
  g.addColorStop(0.42, 'rgba(255,60,110,0.32)');
  g.addColorStop(0.72, 'rgba(205,35,95,0.58)');
  g.addColorStop(1, 'rgba(120,12,60,0.78)');
  ctx.fillStyle = g;
  ctx.fillRect(fx - 200, 0, VIEW_W - fx + 420, VIEW_H);

  // Rolling cloud bands inside the wall.
  ctx.fillStyle = 'rgba(255,120,165,0.10)';
  for (let i = 0; i < 5; i++) {
    const cy = ((i * 173 + state.time * 26) % (VIEW_H + 160)) - 80;
    ctx.beginPath();
    ctx.ellipse(fx + 130, cy, 240, 46, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Lit, wobbling front edge: wide soft pass under a bright core line.
  const edgePath = () => {
    ctx.beginPath();
    for (let y = 0; y <= VIEW_H; y += 22) {
      const wob = Math.sin(y * 0.045 + state.time * 4.2) * 13 + Math.sin(y * 0.013 - state.time * 1.7) * 9;
      if (y === 0) ctx.moveTo(fx + wob, y); else ctx.lineTo(fx + wob, y);
    }
  };
  ctx.strokeStyle = 'rgba(255,90,140,0.3)';
  ctx.lineWidth = 11;
  edgePath();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,160,190,0.95)';
  ctx.lineWidth = 3.4;
  edgePath();
  ctx.stroke();

  drawLightning(ctx, state, fx);

  // Debris streaming out of the wall.
  const rng = makeRng(Math.floor(state.time * 3));
  ctx.strokeStyle = 'rgba(255,170,195,0.5)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 14; i++) {
    const y = rng() * VIEW_H;
    const x = fx + rng() * 160;
    const len = 14 + rng() * 30;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - len, y + (rng() - 0.5) * 8);
    ctx.stroke();
  }
  ctx.restore();
}

function drawLightning(ctx, state, fx) {
  const slot = Math.floor(state.time * 2.4);
  const rng = makeRng(slot * 31 + 7);
  if (rng() < 0.42) return;
  const bolts = 1 + Math.floor(rng() * 2);
  ctx.strokeStyle = 'rgba(255,235,245,0.92)';
  ctx.lineWidth = 2.2;
  for (let b = 0; b < bolts; b++) {
    let x = fx + 30 + rng() * 150;
    let y = rng() * VIEW_H * 0.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    const steps = 5 + Math.floor(rng() * 4);
    for (let i = 0; i < steps; i++) {
      x += (rng() - 0.5) * 46;
      y += 26 + rng() * 40;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}
