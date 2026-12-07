// Deep-space backdrop: layered nebula gas with bright cores and filaments,
// parallax star layers, distant spiral galaxies and a soft vignette.
// The slow layers are painted once per expedition into offscreen canvases
// and blitted each frame, so the frame cost stays low even on software
// rendering; only the nearest stars twinkle live.

import { makeRng } from './rng.js';
import { WORLD_W, WORLD_H } from './world.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;

const FAR_F = 0.3;
const MID_F = 0.5;

function cloudLobe(ctx, x, y, r, hue, alpha) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, 'hsla(' + hue + ', 88%, 62%, ' + alpha + ')');
  g.addColorStop(0.45, 'hsla(' + hue + ', 85%, 50%, ' + alpha * 0.55 + ')');
  g.addColorStop(1, 'hsla(' + hue + ', 85%, 45%, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function makeLayer(f) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(WORLD_W * f) + VIEW_W;
  canvas.height = Math.ceil(WORLD_H * f) + VIEW_H;
  return canvas;
}

// Paint the far layer: hero colour masses, galaxies and the two dimmer
// star layers, in parallax space (world coordinates scaled by FAR_F).
function paintFarLayer(state) {
  const canvas = makeLayer(FAR_F);
  const ctx = canvas.getContext('2d');
  const base = ctx.createLinearGradient(0, 0, 0, canvas.height);
  base.addColorStop(0, '#060a1e');
  base.addColorStop(0.55, '#070b24');
  base.addColorStop(1, '#04060f');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const heroes = [
    { x: 900, y: 700, r: 620, hue: 262, a: 0.30 },
    { x: 2500, y: 1500, r: 720, hue: 282, a: 0.27 },
    { x: 3700, y: 800, r: 640, hue: 318, a: 0.22 },
    { x: 1600, y: 2350, r: 660, hue: 174, a: 0.24 },
    { x: 3300, y: 2300, r: 600, hue: 199, a: 0.20 },
    { x: 500, y: 1800, r: 520, hue: 222, a: 0.18 },
  ];
  for (const h of heroes) {
    cloudLobe(ctx, h.x * FAR_F + VIEW_W / 2, h.y * FAR_F + VIEW_H / 2, h.r * FAR_F * 2.2, h.hue, h.a);
    cloudLobe(ctx, h.x * FAR_F + VIEW_W / 2 + 60, h.y * FAR_F + VIEW_H / 2 - 40, h.r * FAR_F * 1.2, h.hue, h.a * 0.8);
  }
  ctx.restore();

  for (const g of state.world.galaxies) {
    const x = g.x * FAR_F + VIEW_W / 2, y = g.y * FAR_F + VIEW_H / 2;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(g.tilt);
    ctx.scale(1, 0.42);
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, g.r);
    glow.addColorStop(0, 'hsla(' + g.hue + ', 80%, 82%, 0.30)');
    glow.addColorStop(0.4, 'hsla(' + g.hue + ', 75%, 62%, 0.12)');
    glow.addColorStop(1, 'hsla(' + g.hue + ', 75%, 55%, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, g.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'hsla(' + g.hue + ', 85%, 85%, 0.28)';
    ctx.lineWidth = 2.4;
    for (const arm of [0, Math.PI]) {
      ctx.beginPath();
      for (let t = 0; t <= 1; t += 0.08) {
        const a = arm + t * 2.6;
        const rr = g.r * (0.12 + t * 0.8);
        const px = Math.cos(a) * rr, py = Math.sin(a) * rr;
        if (t === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  for (const s of state.world.stars) {
    if (s.layer === 2) continue;
    const x = s.x * FAR_F + VIEW_W / 2, y = s.y * FAR_F + VIEW_H / 2;
    ctx.fillStyle = s.layer === 1 ? 'rgba(200,215,255,0.55)' : 'rgba(165,185,230,0.34)';
    ctx.beginPath();
    ctx.arc(x, y, s.s * 0.8, 0, Math.PI * 2);
    ctx.fill();
  }
  return canvas;
}

// Paint the mid layer: the seeded nebula clouds with lobes and filaments.
function paintMidLayer(state) {
  const canvas = makeLayer(MID_F);
  const ctx = canvas.getContext('2d');
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (const n of state.world.nebulae) {
    const x = n.x * MID_F + VIEW_W / 2, y = n.y * MID_F + VIEW_H / 2;
    const r = n.r * MID_F * 1.6;
    for (const lobe of n.lobes) {
      cloudLobe(ctx, x + lobe.dx * r, y + lobe.dy * r, lobe.rr * r, n.hue, lobe.a);
    }
    cloudLobe(ctx, x, y, r * 0.3, n.hue, 0.30);
    const rng = makeRng(n.seed);
    ctx.strokeStyle = 'hsla(' + n.hue + ', 90%, 78%, 0.16)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const a0 = rng() * Math.PI * 2;
      const rr = r * (0.25 + rng() * 0.4);
      ctx.beginPath();
      ctx.arc(x + (rng() - 0.5) * r * 0.4, y + (rng() - 0.5) * r * 0.3, rr, a0, a0 + 1.1 + rng());
      ctx.stroke();
    }
  }
  ctx.restore();
  return canvas;
}

function backdropCache(state) {
  const key = state.seed + ':' + state.expedition;
  if (!state._backdropCache || state._backdropCache.key !== key) {
    state._backdropCache = { key, far: paintFarLayer(state), mid: paintMidLayer(state) };
  }
  return state._backdropCache;
}

export function drawBackdrop(ctx, state, cam) {
  const cache = backdropCache(state);
  ctx.drawImage(cache.far, cam.x * FAR_F, cam.y * FAR_F, VIEW_W, VIEW_H, 0, 0, VIEW_W, VIEW_H);
  ctx.drawImage(cache.mid, cam.x * MID_F, cam.y * MID_F, VIEW_W, VIEW_H, 0, 0, VIEW_W, VIEW_H);
  drawNearStars(ctx, state, cam);
}

function drawNearStars(ctx, state, cam) {
  const f = 0.81;
  for (const s of state.world.stars) {
    if (s.layer !== 2) continue;
    let x = (s.x - cam.x * f) % VIEW_W;
    if (x < 0) x += VIEW_W;
    let y = (s.y - cam.y * f) % VIEW_H;
    if (y < 0) y += VIEW_H;
    const twinkle = 0.72 + 0.28 * Math.sin(state.time * 1.7 + s.tw);
    ctx.fillStyle = s.hue ? 'hsla(' + s.hue + ', 90%, 86%, ' + twinkle + ')' : 'rgba(234,242,255,' + twinkle + ')';
    ctx.beginPath();
    ctx.arc(x, y, s.s, 0, Math.PI * 2);
    ctx.fill();
    if (s.s > 1.9) {
      ctx.strokeStyle = 'rgba(220,235,255,' + 0.4 * twinkle + ')';
      ctx.lineWidth = 1;
      const len = s.s * 4.2;
      ctx.beginPath();
      ctx.moveTo(x - len, y); ctx.lineTo(x + len, y);
      ctx.moveTo(x, y - len); ctx.lineTo(x, y + len);
      ctx.stroke();
    }
  }
}

let vignetteCache = null;

export function drawVignette(ctx, danger) {
  if (!vignetteCache) {
    vignetteCache = [false, true].map(d => {
      const canvas = document.createElement('canvas');
      canvas.width = VIEW_W;
      canvas.height = VIEW_H;
      const c = canvas.getContext('2d');
      const g = c.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.42, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.95);
      g.addColorStop(0, 'rgba(2,4,10,0)');
      g.addColorStop(1, d ? 'rgba(60,4,16,0.42)' : 'rgba(2,4,10,0.30)');
      c.fillStyle = g;
      c.fillRect(0, 0, VIEW_W, VIEW_H);
      return canvas;
    });
  }
  ctx.drawImage(vignetteCache[danger ? 1 : 0], 0, 0);
}
