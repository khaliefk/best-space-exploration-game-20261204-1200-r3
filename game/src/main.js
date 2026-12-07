// Drift Atlas entry point: wires input, the expedition rules, the world
// renderer, the HUD, the star chart screen and the title, dock and end
// screens together, and runs the frame loop.

import { createExpedition, startPlay, updateExpedition, tryDock, chooseUpgrade } from './expedition.js';
import { startScan } from './scan.js';
import { createInput } from './input.js';
import { cameraFor, drawWorld, VIEW_W, VIEW_H } from './render.js';
import { drawHud } from './hud.js';
import { drawChartScreen, bodyAtChartPoint, chartToWorld } from './chart.js';
import { drawTitleScreen, drawDockScreen, drawEndScreen, dockCardAt } from './screens.js';
import { applyShotMode } from './shots.js';
import * as sfx from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const input = createInput(canvas);

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const shot = params.get('shot');

let state = createExpedition(seed, 1);
let paused = false;
if (shot) applyShotMode(state, shot);

let last = performance.now();
let alarmAt = 0;

function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  input.poll();
  handleKeys(dt);
  if (shot) {
    // Screenshot staging: hold the composed moment still, only the
    // pulsing effects keep breathing.
    state.time += dt;
    for (const f of state.floaters) f.t = Math.min(f.t + dt, 0.5);
    for (const p of state.pings) p.t = Math.min(p.t + dt, 0.6);
    for (const b of state.bursts) b.t = Math.min(b.t + dt, 0.7);
    draw();
    input.consume();
    requestAnimationFrame(frame);
    return;
  }
  if (!paused && state.mode === 'play' && !state.chartOpen) {
    const before = { charted: state.chartedCount, hull: state.hull, pings: state.pings.length };
    updateExpedition(state, input, dt);
    if (state.chartedCount > before.charted) sfx.playChart();
    if (state.hull < before.hull - 3) sfx.playHit();
    if (state.pings.length > before.pings) sfx.playPing();
    if (state.ship.x > state.storm.frontX && state.time - alarmAt > 2.5) {
      alarmAt = state.time;
      sfx.playAlarm();
    }
  } else if (state.chartOpen) {
    // The chart holds the world still; only its pulses breathe.
    state.time += dt;
  }
  if (state.mode === 'dock') {
    state.storm.elapsed += dt;
    state.storm.frontX -= state.storm.speed * dt;
    state.time += dt;
  }
  draw();
  input.consume();
  requestAnimationFrame(frame);
}

function handleKeys(dt) {
  if (input.mutePressed) sfx.setMuted(!sfx.isMuted());
  if (input.pausePressed && state.chartOpen) {
    state.chartOpen = false;
    sfx.playUi();
    return;
  }
  if (input.pausePressed && (state.mode === 'play' || paused)) paused = !paused;
  if (state.mode === 'title' && input.startPressed) {
    startPlay(state);
    sfx.playDock();
    return;
  }
  if (state.mode === 'win' || state.mode === 'lose') {
    if (input.startPressed || input.restartPressed) {
      const next = state.mode === 'win' && input.startPressed ? state.expedition + 1 : state.expedition;
      state = createExpedition(seed + next * 13, next);
      startPlay(state);
    }
    return;
  }
  if (state.mode === 'dock') {
    if (input.upgradePressed >= 0 && chooseUpgrade(state, input.upgradePressed)) sfx.playDock();
    if (input.click) {
      const idx = dockCardAt(input.click.x, input.click.y);
      if (idx >= 0 && chooseUpgrade(state, idx)) sfx.playDock();
    }
    return;
  }
  if (state.mode !== 'play' || paused) return;
  if (input.chartPressed) {
    state.chartOpen = !state.chartOpen;
    sfx.playUi();
    return;
  }
  if (state.chartOpen) {
    if (input.click) {
      const body = bodyAtChartPoint(state, input.click.x, input.click.y);
      state.waypoint = body ? { x: body.x, y: body.y } : chartToWorld(input.click.x, input.click.y);
      sfx.playPing();
    }
    return;
  }
  if (input.scanPressed && startScan(state)) sfx.playScan();
  if (input.dockPressed && tryDock(state)) sfx.playDock();
  if (input.click && input.click.x < 1000 && input.click.y > 76 && input.click.y < VIEW_H - 72) {
    const cam = cameraFor(state);
    state.waypoint = { x: input.click.x + cam.x, y: input.click.y + cam.y };
    sfx.playPing();
  }
  if (input.restartPressed) {
    state = createExpedition(seed + state.expedition * 13, state.expedition);
    startPlay(state);
  }
}

function draw() {
  if (state.mode === 'title') {
    drawTitleScreen(ctx, state);
  } else {
    const cam = cameraFor(state);
    drawWorld(ctx, state, cam);
    drawHud(ctx, state, cam);
    if (state.chartOpen) drawChartScreen(ctx, state);
    if (state.mode === 'dock') drawDockScreen(ctx, state);
    if (state.mode === 'win' || state.mode === 'lose') drawEndScreen(ctx, state);
  }
  if (paused) {
    ctx.fillStyle = 'rgba(4,6,16,0.55)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 38px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', VIEW_W / 2, VIEW_H / 2);
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillStyle = '#a9bde0';
    ctx.fillText('Press P to resume', VIEW_W / 2, VIEW_H / 2 + 32);
  }
  status.textContent = 'Fuel ' + Math.ceil(state.fuel) + ', hull ' + Math.ceil(state.hull) +
    ', data banked ' + state.dataBanked + ' of ' + state.target + ', charted ' + state.chartedCount + ' of 14.';
}

window.__driftAtlas = { get state() { return state; } };
requestAnimationFrame(frame);
