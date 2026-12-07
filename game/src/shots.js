// Deterministic staged states for screenshots, reached with ?shot=cover
// and friends. Each one is a real moment of play, set up honestly:
// worlds marked charted are charted, the log says what happened, and the
// ship sits where a pilot would have flown it.

import { pushLog, pushFloater } from './scan.js';
import { tryDock } from './expedition.js';

function chartQuietly(state, body, note) {
  body.scanned = true;
  body.charted = true;
  body.chartProgress = 1;
  state.chartedCount++;
  if (note) pushLog(state, note, 'find');
}

function placeShip(state, x, y, angle, vx, vy, boosting) {
  // Keep the staged frame clean: no rock parked on the ship's nose.
  for (const rock of state.world.rocks) {
    if (Math.hypot(rock.x - x, rock.y - y) < 120) rock.y += 190;
  }
  state.ship.x = x;
  state.ship.y = y;
  state.ship.vx = vx;
  state.ship.vy = vy;
  state.ship.angle = angle;
  state.ship.thrusting = true;
  state.ship.boosting = !!boosting;
  // Seed the engine trail behind the hull so the still frame has motion.
  state.ship.trail = [];
  for (let i = 0; i < 26; i++) {
    state.ship.trail.push({
      x: x - Math.cos(angle) * (14 + i * 7),
      y: y - Math.sin(angle) * (14 + i * 7) + Math.sin(i * 0.8) * 2,
      t: i * 0.03, boost: !!boosting,
    });
  }
  for (let i = 0; i < 16; i++) {
    state.particles.push({
      x: x - Math.cos(angle) * (30 + i * 8) + (i % 3 - 1) * 4,
      y: y - Math.sin(angle) * (30 + i * 8) + (i % 4 - 1.5) * 3,
      vx: 0, vy: 0, t: i * 0.035, life: 0.65, hue: boosting ? 28 : 199,
    });
  }
}

export function applyShotMode(state, mode) {
  const bodies = state.world.bodies;
  state.mode = 'play';
  state.time = 74;

  if (mode === 'cover') {
    // Boosting toward the gas giant, scan pulse answering off its rings,
    // a charted rocky world astern, two discoveries already in the log.
    const giant = bodies[5];
    state.time = 16;
    chartQuietly(state, bodies[0], 'Charted ' + bodies[0].name + ' (rocky world): +' + bodies[0].value + ' data held.');
    state.time = 33;
    chartQuietly(state, bodies[1], 'Charted ' + bodies[1].name + ' (ice world): +' + bodies[1].value + ' data held.');
    state.time = 35;
    pushLog(state, 'Coolant ice patched the hull: +14.', 'good');
    bodies[2].scanned = true;
    giant.scanned = true;
    state.time = 71;
    pushLog(state, 'Scan: ' + giant.name + ', gas giant, worth about ' + giant.value + ' data.', 'scan');
    state.time = 74;
    state.dataHeld = bodies[0].value + bodies[1].value;
    state.dataBanked = 210;
    state.fuel = 63;
    state.hull = 86;
    state.storm.elapsed = 74;
    state.storm.frontX -= state.storm.speed * 74;
    placeShip(state, giant.x - 242, giant.y - 28, -0.11, 205, -24, true);
    state.scan.active = true;
    state.scan.r = 268;
    state.pings.push({ x: giant.x, y: giant.y, t: 0.35, body: giant });
    pushFloater(state, giant.x, giant.y - giant.r * 1.3 - 96, 'CONTACT · ~' + giant.value, '#7cdcff', 20);
    state.waypoint = { x: giant.x, y: giant.y };
    state.banner = {
      title: giant.name + ' — gas giant',
      sub: 'Drive gas rich · ~' + giant.value + ' data · ride its gravity, scoop +26 fuel',
      kind: 'gas', t: 0.7,
    };
  } else if (mode === 'discovery') {
    // Mid-chart at the ruined world, beam streaming, storm wall closing.
    state.time = 21;
    chartQuietly(state, bodies[0], 'Charted ' + bodies[0].name + ' (rocky world): +' + bodies[0].value + ' data held.');
    state.time = 58;
    chartQuietly(state, bodies[3], 'Charted ' + bodies[3].name + ' (rocky world): +' + bodies[3].value + ' data held.');
    state.time = 60;
    pushLog(state, 'Cracked a fuel cell out of the regolith: +9 fuel.', 'good');
    const target = bodies[7];
    target.scanned = true;
    target.chartProgress = 0.62;
    state.time = 119;
    pushLog(state, 'Scan: ' + target.name + ', ruined world, worth about ' + target.value + ' data.', 'scan');
    state.time = 126;
    pushLog(state, 'Charting ' + target.name + '... hold position.', 'info');
    state.time = 128;
    state.chartTarget = target;
    state.dataHeld = bodies[0].value + bodies[3].value;
    state.dataBanked = 210;
    state.fuel = 48;
    state.hull = 78;
    state.storm.elapsed = 128;
    state.storm.frontX = target.x + 262;
    placeShip(state, target.x - target.r - 108, target.y + 24, 0.08, 26, 6, false);
    state.bursts.push({ x: target.x, y: target.y, t: 0.5, hue: target.hue });
    state.banner = {
      title: target.name + ' — ruined world',
      sub: 'Dead towers, still warm · ~' + target.value + ' data · the towers point at the anomaly',
      kind: 'ruins', t: 0.7,
    };
  } else if (mode === 'chart') {
    // Full star chart with four worlds charted and the storm shaded in.
    state.time = 18;
    chartQuietly(state, bodies[0], 'Charted ' + bodies[0].name + ' (rocky world): +' + bodies[0].value + ' data held.');
    state.time = 39;
    chartQuietly(state, bodies[1], 'Charted ' + bodies[1].name + ' (ice world): +' + bodies[1].value + ' data held.');
    state.time = 74;
    chartQuietly(state, bodies[4], 'Charted ' + bodies[4].name + ' (ocean world): +' + bodies[4].value + ' data held.');
    state.time = 104;
    chartQuietly(state, bodies[5], 'Charted ' + bodies[5].name + ' (gas giant): +' + bodies[5].value + ' data held.');
    state.time = 106;
    pushLog(state, 'Scooped drive gas at ' + bodies[5].name + ': +26 fuel.', 'good');
    state.time = 132;
    bodies[2].scanned = true;
    bodies[6].scanned = true;
    bodies[7].scanned = true;
    bodies[12].scanned = true;
    state.dataHeld = 288;
    state.dataBanked = 420;
    state.fuel = 57;
    state.hull = 81;
    state.storm.elapsed = 132;
    state.storm.frontX = 3050;
    placeShip(state, bodies[7].x - 260, bodies[7].y - 90, 0.3, 120, 40, false);
    state.waypoint = { x: bodies[7].x, y: bodies[7].y };
    state.chartOpen = true;
  } else if (mode === 'title') {
    state.mode = 'title';
    state.time = 12;
    placeShip(state, 1950, 1180, -0.24, 0, 0, false);
    state.ship.thrusting = false;
  } else if (mode === 'dock') {
    chartQuietly(state, bodies[0], 'Charted ' + bodies[0].name + ' (rocky world): +' + bodies[0].value + ' data held.');
    chartQuietly(state, bodies[1], 'Charted ' + bodies[1].name + ' (ice world): +' + bodies[1].value + ' data held.');
    chartQuietly(state, bodies[4], 'Charted ' + bodies[4].name + ' (ocean world): +' + bodies[4].value + ' data held.');
    state.dataHeld = bodies[0].value + bodies[1].value + bodies[4].value;
    state.fuel = 31;
    state.hull = 82;
    state.storm.elapsed = 96;
    state.storm.frontX -= state.storm.speed * 96;
    placeShip(state, 340, 1400, 0, 0, 0, false);
    state.ship.thrusting = false;
    tryDock(state);
  }
  return state;
}
