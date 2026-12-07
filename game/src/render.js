// Scene composition: the camera, the hero survey ship with its engine
// trail, world labels on readable pills and the order every layer is
// painted in. The ship is drawn large with a glowing canopy, wing fins
// and a layered flame so its silhouette reads at thumbnail size.

import { HOME, WORLD_W, WORLD_H, BODY_KINDS } from './world.js';
import { VIEW_W, VIEW_H, drawBackdrop, drawVignette } from './backdrop.js';
import { paintBody, paintHomeStation, paintRock, visualRadius } from './planetArt.js';
import { drawCourseLine, drawScanPulse, drawChartBeam, drawBursts, drawPings, drawParticles, drawFloaters, drawStormWall } from './effects.js';
import { stormTimeLeft } from './world.js';

export { VIEW_W, VIEW_H };

export function cameraFor(state) {
  const ship = state.ship;
  const cx = Math.max(0, Math.min(WORLD_W - VIEW_W, ship.x - VIEW_W * 0.42));
  const cy = Math.max(0, Math.min(WORLD_H - VIEW_H, ship.y - VIEW_H * 0.5));
  const shake = state.shake > 0 ? state.shake * 12 : 0;
  return {
    x: cx + (shake ? (Math.random() - 0.5) * shake : 0),
    y: cy + (shake ? (Math.random() - 0.5) * shake : 0),
  };
}

export function drawWorld(ctx, state, cam) {
  drawBackdrop(ctx, state, cam);
  drawCourseLine(ctx, state, cam);
  drawHome(ctx, state, cam);
  for (const b of state.world.bodies) drawBodyWithLabel(ctx, state, b, cam);
  for (const rock of state.world.rocks) {
    const x = rock.x - cam.x, y = rock.y - cam.y;
    if (x < -50 || y < -50 || x > VIEW_W + 50 || y > VIEW_H + 50) continue;
    paintRock(ctx, rock, x, y);
  }
  drawStormWall(ctx, state, cam);
  drawScanPulse(ctx, state, cam);
  drawChartBeam(ctx, state, cam);
  drawBursts(ctx, state, cam);
  drawPings(ctx, state, cam);
  drawShipTrail(ctx, state, cam);
  drawParticles(ctx, state, cam);
  drawHeroShip(ctx, state, cam);
  drawFloaters(ctx, state, cam);
  const danger = state.ship.x > state.storm.frontX - 500 || stormTimeLeft(state.storm) < 40;
  drawVignette(ctx, danger);
}

function drawHome(ctx, state, cam) {
  const x = HOME.x - cam.x, y = HOME.y - cam.y;
  if (x < -220 || y < -220 || x > VIEW_W + 220 || y > VIEW_H + 220) return;
  paintHomeStation(ctx, x, y, HOME.r, state.time);
  drawLabelPill(ctx, x, y - HOME.r - 62, 'HOME STATION', 'bank data · refuel · refit', '#6effaa', true);
  ctx.fillStyle = 'rgba(201,255,224,0.92)';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('slow down, press E to dock', x, y + HOME.r + 68);
}

// Name pill with a kind-colored border: name on top, status underneath.
export function drawLabelPill(ctx, x, y, name, sub, color, strong) {
  ctx.save();
  ctx.font = 'bold ' + (strong ? 17 : 16) + 'px system-ui, sans-serif';
  const nameW = ctx.measureText(name).width;
  ctx.font = '12.5px system-ui, sans-serif';
  const subW = sub ? ctx.measureText(sub).width : 0;
  const w = Math.max(nameW, subW) + 22;
  const h = sub ? 42 : 26;
  ctx.fillStyle = 'rgba(5,8,20,0.78)';
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - h / 2, w, h, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.fillRect(x - w / 2, y - h / 2 + 5, 4, h - 10);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold ' + (strong ? 17 : 16) + 'px system-ui, sans-serif';
  ctx.fillText(name, x + 2, sub ? y - 3 : y + 6);
  if (sub) {
    ctx.fillStyle = 'rgba(216,228,255,0.94)';
    ctx.font = '12.5px system-ui, sans-serif';
    ctx.fillText(sub, x + 2, y + 14);
  }
  ctx.restore();
}

function drawBodyWithLabel(ctx, state, b, cam) {
  const x = b.x - cam.x, y = b.y - cam.y;
  const vr = visualRadius(b);
  if (x < -vr * 2.6 || y < -vr * 2.6 || x > VIEW_W + vr * 2.6 || y > VIEW_H + vr * 2.6) return;
  paintBody(ctx, b, x, y, state.time);
  // Labels only for worlds whose disc is actually in the play area,
  // clamped inside it so pills never clip at the edges or slide under
  // the side panels.
  if (x < -vr * 0.35 || x > 1004 + vr * 0.35 || y < 60 || y > VIEW_H - 60) return;
  const known = b.scanned || b.charted;
  const kind = BODY_KINDS[b.kind];
  const color = b.charted ? '#6effaa' : known ? 'hsl(' + b.hue + ', 85%, 72%)' : '#8fa5cc';
  const name = b.charted ? b.name + ' ✓' : known ? b.name : 'Unidentified signal';
  const sub = b.charted
    ? kind.label + ' · charted'
    : known
      ? kind.label + ' · ~' + b.value + ' data'
      : 'scan to identify';
  const pillX = Math.max(96, Math.min(912, x));
  const pillY = Math.max(106, Math.min(VIEW_H - 104, y - vr - 34));
  drawLabelPill(ctx, pillX, pillY, name, sub, color, known);
  if (known && !b.charted && state.chartTarget !== b) {
    // Gold value chip under the world: the prize, priced at a glance.
    ctx.save();
    ctx.font = 'bold 14px system-ui, sans-serif';
    const text = '+' + b.value + ' DATA';
    const w = ctx.measureText(text).width + 18;
    ctx.fillStyle = 'rgba(58,42,4,0.85)';
    ctx.strokeStyle = '#ffd66e';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x - w / 2, y + vr + 12, w, 24, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffe9a8';
    ctx.textAlign = 'center';
    ctx.fillText(text, x, y + vr + 29);
    ctx.restore();
  }
}

function drawShipTrail(ctx, state, cam) {
  const trail = state.ship.trail;
  if (trail.length < 2) return;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (let i = trail.length - 1; i >= 1; i--) {
    const p = trail[i];
    const a = 1 - p.t / 0.85;
    ctx.fillStyle = p.boost
      ? 'hsla(28, 95%, 62%, ' + a * 0.4 + ')'
      : 'hsla(199, 92%, 64%, ' + a * 0.34 + ')';
    ctx.beginPath();
    ctx.arc(p.x - cam.x, p.y - cam.y, 4 + a * 9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// The hero ship: a bright survey dart roughly ninety pixels long, with a
// glowing canopy, orange wing stripes, blinking nav lights, a layered
// engine flame and sci-fi target brackets carrying a YOU tag.
export function drawHeroShip(ctx, state, cam) {
  const ship = state.ship;
  const x = ship.x - cam.x, y = ship.y - cam.y;
  paintShipHull(ctx, x, y, ship.angle, ship.thrusting, ship.boosting, state.time, 1);

  // Target brackets and YOU tag.
  ctx.save();
  ctx.strokeStyle = 'rgba(124,220,255,0.85)';
  ctx.lineWidth = 2.2;
  const br = 52, bl = 13;
  ctx.beginPath();
  for (const [cx, cy, dx, dy] of [[-1, -1, 1, 1], [1, -1, -1, 1], [1, 1, -1, -1], [-1, 1, 1, -1]]) {
    ctx.moveTo(x + cx * br, y + cy * br - dy * bl);
    ctx.lineTo(x + cx * br, y + cy * br);
    ctx.lineTo(x + cx * br - dx * bl, y + cy * br);
  }
  ctx.stroke();
  ctx.font = 'bold 12px system-ui, sans-serif';
  const label = 'YOU · SSV ATLAS';
  const w = ctx.measureText(label).width + 14;
  ctx.fillStyle = 'rgba(5,8,20,0.78)';
  ctx.strokeStyle = 'rgba(124,220,255,0.8)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - br - 26, w, 19, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#aee9ff';
  ctx.textAlign = 'center';
  ctx.fillText(label, x, y - br - 12);
  ctx.restore();

  if (ship.invuln > 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(160,235,255,' + (0.35 + ship.invuln * 0.5) + ')';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(x, y, 46, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

// Hull painter shared by the game view and the title screen.
export function paintShipHull(ctx, x, y, angle, thrusting, boosting, time, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);

  // Engine glow halo.
  if (thrusting) {
    const halo = ctx.createRadialGradient(-26, 0, 2, -26, 0, boosting ? 64 : 44);
    halo.addColorStop(0, boosting ? 'rgba(255,170,80,0.55)' : 'rgba(124,220,255,0.5)');
    halo.addColorStop(1, 'rgba(124,220,255,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(-26, 0, boosting ? 64 : 44, 0, Math.PI * 2);
    ctx.fill();
    // Layered flame.
    const flick = Math.sin(time * 42) * 4 + Math.random() * 5;
    const len = (boosting ? 58 : 36) + flick;
    ctx.fillStyle = boosting ? 'rgba(255,120,50,0.55)' : 'rgba(80,180,255,0.5)';
    ctx.beginPath();
    ctx.moveTo(-24, -9);
    ctx.lineTo(-24 - len, 0);
    ctx.lineTo(-24, 9);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = boosting ? '#ffb35c' : '#aee9ff';
    ctx.beginPath();
    ctx.moveTo(-24, -5.5);
    ctx.lineTo(-24 - len * 0.62, 0);
    ctx.lineTo(-24, 5.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(-24, -2.6);
    ctx.lineTo(-24 - len * 0.34, 0);
    ctx.lineTo(-24, 2.6);
    ctx.closePath();
    ctx.fill();
  }

  // Wing fins.
  ctx.fillStyle = '#ff7847';
  ctx.strokeStyle = '#8a2f14';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-6, -10);
  ctx.lineTo(-26, -26);
  ctx.lineTo(-30, -12);
  ctx.lineTo(-18, -4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-6, 10);
  ctx.lineTo(-26, 26);
  ctx.lineTo(-30, 12);
  ctx.lineTo(-18, 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Main hull.
  const hull = ctx.createLinearGradient(0, -16, 0, 16);
  hull.addColorStop(0, '#ffffff');
  hull.addColorStop(0.5, '#dfe9ff');
  hull.addColorStop(1, '#9db4dd');
  ctx.fillStyle = hull;
  ctx.strokeStyle = '#22365e';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(44, 0);
  ctx.lineTo(16, -9);
  ctx.lineTo(-12, -13);
  ctx.lineTo(-26, -8);
  ctx.lineTo(-22, 0);
  ctx.lineTo(-26, 8);
  ctx.lineTo(-12, 13);
  ctx.lineTo(16, 9);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Spine stripe and panel lines.
  ctx.strokeStyle = '#ff7847';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(40, 0);
  ctx.lineTo(-18, 0);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(34,54,94,0.55)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(8, -10);
  ctx.lineTo(2, 10);
  ctx.moveTo(-10, -12);
  ctx.lineTo(-14, 12);
  ctx.stroke();

  // Glowing canopy.
  const canopy = ctx.createRadialGradient(16, -2, 1, 14, 0, 10);
  canopy.addColorStop(0, '#d8fbff');
  canopy.addColorStop(0.55, '#38c8e8');
  canopy.addColorStop(1, '#0d5f86');
  ctx.fillStyle = canopy;
  ctx.beginPath();
  ctx.ellipse(14, 0, 10, 6.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#22365e';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Engine nozzles.
  ctx.fillStyle = '#33415e';
  ctx.fillRect(-28, -8, 5, 5);
  ctx.fillRect(-28, 3, 5, 5);

  // Blinking navigation lights: red port, green starboard.
  const blink = Math.sin(time * 4.4) > 0.1;
  ctx.fillStyle = blink ? '#ff5d6c' : 'rgba(255,93,108,0.3)';
  ctx.beginPath();
  ctx.arc(-26, -24, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = blink ? '#6effaa' : 'rgba(110,255,170,0.3)';
  ctx.beginPath();
  ctx.arc(-26, 24, 3, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}
