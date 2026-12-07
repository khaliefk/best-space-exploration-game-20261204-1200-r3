// Planet painting. Every kind of world gets its own surface: banded gas
// giants with ring systems and moons, cracked ice, ocean continents under
// cloud swirls, cratered rock, ruined towers, a burning anomaly and the
// cache-buoy depot. All of it is drawn in code, seeded per world, with a
// lit limb, a dark terminator and an atmosphere rim so each world reads
// as a place in a single frame.

import { makeRng } from './rng.js';

export const VISUAL_SCALE = 1.3;

export function visualRadius(body) {
  return body.r * VISUAL_SCALE;
}

function sphereBase(ctx, x, y, r, hue, known) {
  const g = ctx.createRadialGradient(x - r * 0.38, y - r * 0.38, r * 0.08, x, y, r * 1.02);
  if (known) {
    g.addColorStop(0, 'hsl(' + hue + ', 88%, 78%)');
    g.addColorStop(0.45, 'hsl(' + hue + ', 80%, 52%)');
    g.addColorStop(0.8, 'hsl(' + hue + ', 74%, 30%)');
    g.addColorStop(1, 'hsl(' + hue + ', 70%, 16%)');
  } else {
    g.addColorStop(0, '#66779e');
    g.addColorStop(0.6, '#33415e');
    g.addColorStop(1, '#141c30');
  }
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function terminator(ctx, x, y, r) {
  const g = ctx.createRadialGradient(x - r * 0.45, y - r * 0.45, r * 0.3, x + r * 0.35, y + r * 0.4, r * 1.25);
  g.addColorStop(0, 'rgba(0,0,10,0)');
  g.addColorStop(0.66, 'rgba(0,0,12,0.04)');
  g.addColorStop(1, 'rgba(0,0,14,0.42)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function atmosphere(ctx, x, y, r, hue, strength) {
  const g = ctx.createRadialGradient(x, y, r * 0.92, x, y, r * 1.3);
  g.addColorStop(0, 'hsla(' + hue + ', 92%, 72%, ' + strength + ')');
  g.addColorStop(1, 'hsla(' + hue + ', 92%, 65%, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r * 1.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'hsla(' + hue + ', 95%, 84%, 0.75)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, r, Math.PI * 0.7, Math.PI * 1.75);
  ctx.stroke();
}

function clipped(ctx, x, y, r, draw) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.clip();
  draw();
  ctx.restore();
}

function paintRocky(ctx, x, y, r, hue, seed) {
  const rng = makeRng(seed);
  clipped(ctx, x, y, r, () => {
    for (let i = 0; i < 7; i++) {
      const cx = x + (rng() - 0.5) * r * 1.5;
      const cy = y + (rng() - 0.5) * r * 1.5;
      const cr = r * (0.18 + rng() * 0.3);
      ctx.fillStyle = 'hsla(' + (hue + 18) + ', 55%, ' + (30 + rng() * 18) + '%, 0.55)';
      ctx.beginPath();
      ctx.arc(cx, cy, cr, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 9; i++) {
      const cx = x + (rng() - 0.5) * r * 1.6;
      const cy = y + (rng() - 0.5) * r * 1.6;
      const cr = r * (0.05 + rng() * 0.09);
      ctx.fillStyle = 'rgba(20,12,6,0.5)';
      ctx.beginPath();
      ctx.arc(cx, cy, cr, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'hsla(' + hue + ', 80%, 82%, 0.5)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(cx, cy, cr, Math.PI * 0.9, Math.PI * 1.7);
      ctx.stroke();
    }
  });
}

function paintIce(ctx, x, y, r, hue, seed) {
  const rng = makeRng(seed);
  clipped(ctx, x, y, r, () => {
    ctx.fillStyle = 'hsla(' + hue + ', 90%, 88%, 0.75)';
    ctx.beginPath();
    ctx.ellipse(x, y - r * 0.82, r * 0.55, r * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x, y + r * 0.86, r * 0.45, r * 0.24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'hsla(' + hue + ', 95%, 92%, 0.65)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 6; i++) {
      let px = x + (rng() - 0.5) * r * 1.4;
      let py = y + (rng() - 0.5) * r * 1.4;
      ctx.beginPath();
      ctx.moveTo(px, py);
      for (let j = 0; j < 4; j++) {
        px += (rng() - 0.5) * r * 0.5;
        py += (rng() - 0.5) * r * 0.5;
        ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath();
    ctx.ellipse(x - r * 0.3, y - r * 0.34, r * 0.3, r * 0.1, -0.6, 0, Math.PI * 2);
    ctx.fill();
  });
}

function paintOcean(ctx, x, y, r, hue, seed, time) {
  const rng = makeRng(seed);
  clipped(ctx, x, y, r, () => {
    for (let i = 0; i < 5; i++) {
      const cx = x + (rng() - 0.5) * r * 1.4;
      const cy = y + (rng() - 0.5) * r * 1.4;
      ctx.fillStyle = 'hsla(' + (hue - 60) + ', 45%, ' + (38 + rng() * 14) + '%, 0.8)';
      ctx.beginPath();
      for (let j = 0; j < 6; j++) {
        const a = (j / 6) * Math.PI * 2;
        const rr = r * (0.14 + rng() * 0.2);
        const px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr;
        if (j === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = Math.max(2, r * 0.05);
    for (let i = 0; i < 4; i++) {
      const cy = y + (rng() - 0.5) * r * 1.5;
      const drift = Math.sin(time * 0.2 + i * 1.7) * r * 0.06;
      ctx.beginPath();
      ctx.arc(x + drift, cy, r * (0.4 + rng() * 0.45), Math.PI * 1.05, Math.PI * 1.75);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.arc(x - r * 0.34, y - r * 0.36, r * 0.07, 0, Math.PI * 2);
    ctx.fill();
  });
}

function paintGas(ctx, x, y, r, hue, seed, time) {
  const rng = makeRng(seed);
  clipped(ctx, x, y, r, () => {
    const bands = 9;
    for (let i = 0; i < bands; i++) {
      const by = y - r + (i / bands) * r * 2;
      const bh = (r * 2) / bands;
      const light = 54 + (i % 2) * 20 + rng() * 9;
      const bandHue = i % 3 === 1 ? hue + 46 : hue + (i % 3) * 8 - 8;
      ctx.fillStyle = 'hsla(' + bandHue + ', 84%, ' + light + '%, 0.94)';
      ctx.beginPath();
      ctx.moveTo(x - r, by);
      for (let px = -r; px <= r; px += r / 6) {
        ctx.lineTo(x + px, by + Math.sin(px * 0.05 + i * 2.1 + time * 0.15) * r * 0.03);
      }
      ctx.lineTo(x + r, by + bh);
      ctx.lineTo(x - r, by + bh);
      ctx.closePath();
      ctx.fill();
    }
    // One great storm oval, slowly drifting.
    const sx = x + Math.sin(time * 0.07 + seed % 7) * r * 0.3;
    const sy = y + r * 0.28;
    ctx.fillStyle = 'hsla(' + (hue + 60) + ', 85%, 62%, 0.9)';
    ctx.beginPath();
    ctx.ellipse(sx, sy, r * 0.3, r * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(sx, sy, r * 0.2, r * 0.1, 0, 0, Math.PI * 2);
    ctx.stroke();
  });
}

function paintRuins(ctx, x, y, r, hue, seed) {
  const rng = makeRng(seed);
  clipped(ctx, x, y, r, () => {
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = 'hsla(' + hue + ', 62%, ' + (40 + rng() * 14) + '%, 0.5)';
      ctx.beginPath();
      ctx.arc(x + (rng() - 0.5) * r * 1.5, y + (rng() - 0.5) * r * 1.5, r * (0.16 + rng() * 0.24), 0, Math.PI * 2);
      ctx.fill();
    }
    // Tower silhouettes standing on the surface, windows still lit.
    for (let i = 0; i < 7; i++) {
      const px = x + (rng() - 0.5) * r * 1.5;
      const py = y + (rng() - 0.5) * r * 1.3;
      const th = r * (0.14 + rng() * 0.2);
      const tw = Math.max(3, r * 0.07);
      ctx.fillStyle = 'rgba(38,26,10,0.85)';
      ctx.fillRect(px - tw / 2, py - th, tw, th);
      ctx.fillStyle = 'rgba(255,210,110,0.95)';
      ctx.fillRect(px - 1.2, py - th + 3, 2.4, 2.4);
      ctx.fillRect(px - 1.2, py - th * 0.5, 2.4, 2.4);
    }
    // Dead tower lights still warm on the night side.
    for (let i = 0; i < 30; i++) {
      const px = x + (rng() - 0.5) * r * 1.6;
      const py = y + (rng() - 0.5) * r * 1.6;
      ctx.fillStyle = 'rgba(255,196,92,' + (0.4 + rng() * 0.6) + ')';
      ctx.fillRect(px, py, 2.6, 2.6);
    }
    ctx.strokeStyle = 'hsla(' + hue + ', 85%, 78%, 0.5)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(x, y, r * (0.35 + i * 0.2), rng() * 3, rng() * 3 + 1.6);
      ctx.stroke();
    }
    // Warm city glow where the towers cluster.
    for (let i = 0; i < 3; i++) {
      const gx = x + (rng() - 0.5) * r * 1.2;
      const gy = y + (rng() - 0.5) * r * 1.2;
      const glow = ctx.createRadialGradient(gx, gy, 0, gx, gy, r * 0.34);
      glow.addColorStop(0, 'rgba(255,200,100,0.4)');
      glow.addColorStop(1, 'rgba(255,200,100,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(gx, gy, r * 0.34, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  // Broken orbital ring of towers above the limb.
  ctx.save();
  ctx.strokeStyle = 'hsla(' + hue + ', 80%, 70%, 0.8)';
  ctx.lineWidth = 2.4;
  ctx.setLineDash([10, 7]);
  ctx.beginPath();
  ctx.ellipse(x, y, r * 1.45, r * 0.4, -0.22, Math.PI * 1.05, Math.PI * 1.95);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

function paintAnomaly(ctx, x, y, r, hue, time, wobble) {
  const pulse = 1 + Math.sin(time * 3 + wobble) * 0.1;
  const glow = ctx.createRadialGradient(x, y, 0, x, y, r * 2.6 * pulse);
  glow.addColorStop(0, 'hsla(' + hue + ', 95%, 70%, 0.5)');
  glow.addColorStop(1, 'hsla(' + hue + ', 95%, 60%, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, r * 2.6 * pulse, 0, Math.PI * 2);
  ctx.fill();
  // Accretion disk.
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.35);
  for (let i = 0; i < 3; i++) {
    ctx.strokeStyle = 'hsla(' + (hue + i * 14) + ', 95%, ' + (66 + i * 6) + '%, ' + (0.85 - i * 0.2) + ')';
    ctx.lineWidth = 4 - i;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * (1.5 + i * 0.34) * pulse, r * (0.42 + i * 0.1) * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
  // Polar jets.
  ctx.strokeStyle = 'hsla(' + hue + ', 95%, 85%, 0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y - r * 0.5);
  ctx.lineTo(x + Math.sin(time * 2) * 4, y - r * 2.1);
  ctx.moveTo(x, y + r * 0.5);
  ctx.lineTo(x - Math.sin(time * 2) * 4, y + r * 2.1);
  ctx.stroke();
  clipped(ctx, x, y, r, () => {
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(x, y, r * (0.3 + i * 0.22), time * 1.4 + i * 2.1, time * 1.4 + i * 2.1 + 2.2);
      ctx.stroke();
    }
  });
}

function paintDepot(ctx, x, y, r, hue, time) {
  // Cache buoy: hub, tank pods, antenna and a blinking beacon.
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = 'hsla(' + hue + ', 70%, 72%, 0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.9);
  ctx.lineTo(0, -r * 1.5);
  ctx.stroke();
  const blink = Math.sin(time * 3.2) > 0.2;
  ctx.fillStyle = blink ? '#ffe66e' : 'rgba(255,230,110,0.25)';
  ctx.beginPath();
  ctx.arc(0, -r * 1.58, 5, 0, Math.PI * 2);
  ctx.fill();
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#2c4a3a';
    ctx.strokeStyle = '#6effaa';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(side * r * 0.95 - r * 0.28, -r * 0.32, r * 0.56, r * 0.64, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#baffd2';
    ctx.font = 'bold ' + Math.max(9, r * 0.3) + 'px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('FUEL', side * r * 0.95, r * 0.1);
  }
  ctx.fillStyle = '#123524';
  ctx.strokeStyle = '#6effaa';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#c9ffe0';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function paintRingSystem(ctx, x, y, r, hue, front) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.3);
  const bands = [
    { rr: 1.62, w: 0.16, a: 0.5 },
    { rr: 1.86, w: 0.1, a: 0.38 },
    { rr: 2.06, w: 0.06, a: 0.26 },
  ];
  for (const band of bands) {
    ctx.strokeStyle = 'hsla(' + hue + ', 75%, 80%, ' + band.a + ')';
    ctx.lineWidth = r * band.w;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * band.rr, r * band.rr * 0.3, 0, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function paintMoons(ctx, body, x, y, r, time) {
  for (let i = 0; i < body.moons; i++) {
    const orbit = r * (2.3 + i * 0.7);
    const a = time * (0.16 - i * 0.05) + body.wobble + i * 2.4;
    const mx = x + Math.cos(a) * orbit;
    const my = y + Math.sin(a) * orbit * 0.42;
    const mr = Math.max(4, r * 0.13);
    const g = ctx.createRadialGradient(mx - mr * 0.3, my - mr * 0.3, 1, mx, my, mr);
    g.addColorStop(0, '#e8eefc');
    g.addColorStop(1, '#5a6a8c');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, Math.PI * 2);
    ctx.fill();
  }
}

const spriteCache = new Map();

// Static surface sprite for a known world, painted once and blitted.
// Animated parts (moons, anomaly pulse, depot beacon) stay live.
function bodySprite(body) {
  const key = body.id + ':' + body.artSeed + ':' + Math.round(body.r * 10);
  let sprite = spriteCache.get(key);
  if (sprite) return sprite;
  const r = visualRadius(body);
  const size = Math.ceil(r * 5.2);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const c = canvas.getContext('2d');
  const cx = size / 2, cy = size / 2;
  if (body.ring) paintRingSystem(c, cx, cy, r, body.hue, false);
  atmosphere(c, cx, cy, r, body.hue, body.kind === 'gas' ? 0.3 : 0.22);
  sphereBase(c, cx, cy, r, body.hue, true);
  if (body.kind === 'rocky') paintRocky(c, cx, cy, r, body.hue, body.artSeed);
  else if (body.kind === 'ice') paintIce(c, cx, cy, r, body.hue, body.artSeed);
  else if (body.kind === 'ocean') paintOcean(c, cx, cy, r, body.hue, body.artSeed, 0);
  else if (body.kind === 'gas') paintGas(c, cx, cy, r, body.hue, body.artSeed, 0);
  else if (body.kind === 'ruins') paintRuins(c, cx, cy, r, body.hue, body.artSeed);
  terminator(c, cx, cy, r);
  if (body.ring) paintRingSystem(c, cx, cy, r, body.hue, true);
  sprite = { canvas, size };
  if (spriteCache.size > 40) spriteCache.clear();
  spriteCache.set(key, sprite);
  return sprite;
}

const CACHEABLE = new Set(['rocky', 'ice', 'ocean', 'gas', 'ruins']);

// Main entry: paint one world at screen position (x, y).
export function paintBody(ctx, body, x, y, time) {
  const r = visualRadius(body);
  const known = body.scanned || body.charted;
  if (known && CACHEABLE.has(body.kind) && r >= 20) {
    const sprite = bodySprite(body);
    ctx.drawImage(sprite.canvas, x - sprite.size / 2, y - sprite.size / 2);
    if (body.moons) paintMoons(ctx, body, x, y, r, time);
    return;
  }
  if (body.kind === 'depot') {
    atmosphere(ctx, x, y, r * 0.8, body.hue, 0.16);
    if (r < 20) {
      // Chart-scale marker: a green diamond buoy, no tiny text.
      ctx.fillStyle = '#123524';
      ctx.strokeStyle = '#6effaa';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, y - r);
      ctx.lineTo(x + r * 0.8, y);
      ctx.lineTo(x, y + r);
      ctx.lineTo(x - r * 0.8, y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#baffd2';
      ctx.beginPath();
      ctx.arc(x, y, r * 0.3, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    paintDepot(ctx, x, y, r, body.hue, time);
    return;
  }
  if (body.ring && known) paintRingSystem(ctx, x, y, r, body.hue, false);
  if (known) atmosphere(ctx, x, y, r, body.hue, body.kind === 'gas' ? 0.3 : 0.22);
  sphereBase(ctx, x, y, r, body.hue, known);
  if (known) {
    if (body.kind === 'rocky') paintRocky(ctx, x, y, r, body.hue, body.artSeed);
    else if (body.kind === 'ice') paintIce(ctx, x, y, r, body.hue, body.artSeed);
    else if (body.kind === 'ocean') paintOcean(ctx, x, y, r, body.hue, body.artSeed, time);
    else if (body.kind === 'gas') paintGas(ctx, x, y, r, body.hue, body.artSeed, time);
    else if (body.kind === 'ruins') paintRuins(ctx, x, y, r, body.hue, body.artSeed);
    else if (body.kind === 'anomaly') paintAnomaly(ctx, x, y, r, body.hue, time, body.wobble);
  } else {
    paintUnknownSignal(ctx, x, y, r, time, body.wobble);
  }
  terminator(ctx, x, y, r);
  if (body.ring && known) paintRingSystem(ctx, x, y, r, body.hue, true);
  if (known && body.moons) paintMoons(ctx, body, x, y, r, time);
}

function paintUnknownSignal(ctx, x, y, r, time, wobble) {
  const pulse = 0.5 + 0.5 * Math.sin(time * 2.2 + wobble);
  ctx.strokeStyle = 'rgba(160,190,255,' + (0.25 + pulse * 0.4) + ')';
  ctx.lineWidth = 2;
  for (let i = 0; i < 2; i++) {
    ctx.beginPath();
    ctx.arc(x, y, r * (1.25 + i * 0.3) + pulse * 4, -0.7, 0.7);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, r * (1.25 + i * 0.3) + pulse * 4, Math.PI - 0.7, Math.PI + 0.7);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(210,225,255,0.9)';
  ctx.font = 'bold ' + Math.max(16, r * 0.5) + 'px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('?', x, y + r * 0.18);
}

// Home station: ring hub with spokes, solar wings and blinking dock lights.
export function paintHomeStation(ctx, x, y, r, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = 'rgba(110,255,170,0.55)';
  ctx.setLineDash([7, 9]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, r + 46, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#1d3a5f';
    ctx.strokeStyle = '#7cdcff';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(side * r * 1.35 - r * 0.5, -r * 0.22, r * 1.0, r * 0.44, 4);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(124,220,255,0.5)';
    ctx.beginPath();
    for (let i = 1; i < 4; i++) {
      ctx.moveTo(side * r * 1.35 - r * 0.5 + (i * r) / 4, -r * 0.22);
      ctx.lineTo(side * r * 1.35 - r * 0.5 + (i * r) / 4, r * 0.22);
    }
    ctx.stroke();
  }
  ctx.fillStyle = '#123524';
  ctx.strokeStyle = '#6effaa';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.58, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + time * 0.08;
    ctx.moveTo(Math.cos(a) * r * 0.58, Math.sin(a) * r * 0.58);
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.stroke();
  ctx.fillStyle = '#c9ffe0';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const on = Math.sin(time * 2.4 + i * 1.3) > 0;
    ctx.fillStyle = on ? '#ffe66e' : 'rgba(255,230,110,0.25)';
    ctx.beginPath();
    ctx.arc(Math.cos(a) * r, Math.sin(a) * r, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// Faceted drifting rock with a lit edge.
export function paintRock(ctx, rock, x, y) {
  const rng = makeRng(rock.seed);
  const points = [];
  for (let i = 0; i < 8; i++) {
    const a = rock.angle + (i / 8) * Math.PI * 2;
    const rr = rock.r * (0.7 + rng() * 0.5);
    points.push({ x: x + Math.cos(a) * rr, y: y + Math.sin(a) * rr });
  }
  ctx.fillStyle = '#5d4c3a';
  ctx.strokeStyle = '#b09a78';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  points.forEach((p, i) => { if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,225,180,0.55)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(points[5].x, points[5].y);
  ctx.lineTo(x, y);
  ctx.lineTo(points[6].x, points[6].y);
  ctx.stroke();
  ctx.fillStyle = 'rgba(30,22,14,0.55)';
  ctx.beginPath();
  ctx.arc(x + rock.r * 0.2, y + rock.r * 0.15, rock.r * 0.22, 0, Math.PI * 2);
  ctx.fill();
}
