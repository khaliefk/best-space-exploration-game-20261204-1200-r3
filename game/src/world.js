// Builds one star chart: home station in the west, fourteen worlds worth
// charting spread east, drifting rocks, nebula clouds, distant galaxies
// and the ion storm that eats the chart from the east.

import { makeRng, range, pick, dist } from './rng.js';

export const WORLD_W = 4600;
export const WORLD_H = 2800;
export const HOME = { x: 340, y: 1400, r: 54 };

const NAME_A = ['Vess', 'Orin', 'Talu', 'Keth', 'Mir', 'Sova', 'Arel', 'Dun',
                'Ilya', 'Perr', 'Ost', 'Nemi', 'Cala', 'Rhu', 'Tess', 'Yara'];
const NAME_B = ['ka', 'dor', 'mi', 'th', 'ra', 'sol', 'une', 'vik', 'ara', 'en', 'is', 'or'];

// Every kind of world changes the route in a different way once charted.
export const BODY_KINDS = {
  rocky:   { label: 'Rocky world',  hue: 28,  note: 'mineral seams in the crust',        effect: '+9 fuel from regolith cells' },
  ice:     { label: 'Ice world',    hue: 199, note: 'clean coolant ice under the surface', effect: '+14 hull patched' },
  ocean:   { label: 'Ocean world',  hue: 174, note: 'something is moving in the shallows', effect: 'rich survey data' },
  gas:     { label: 'Gas giant',    hue: 262, note: 'the upper bands are rich in drive gas', effect: '+26 fuel scooped, gravity slingshot' },
  ruins:   { label: 'Ruined world', hue: 46,  note: 'a ring of dead towers, still warm',  effect: 'towers point at the anomaly' },
  anomaly: { label: 'Anomaly',      hue: 318, note: 'the readings fold back on themselves', effect: 'best data on the chart, hull -11' },
  depot:   { label: 'Fuel depot',   hue: 96,  note: 'an old cache buoy, tanks intact',    effect: 'trade up to 40 data for a full tank' },
};

function bodyName(rng, used) {
  for (let i = 0; i < 40; i++) {
    const name = pick(rng, NAME_A) + pick(rng, NAME_B) + '-' + (1 + Math.floor(rng() * 9));
    if (!used.has(name)) { used.add(name); return name; }
  }
  return 'Far-' + used.size;
}

// Fourteen worlds spread east of home. Farther worlds pay more data,
// and the strange ones sit far out where the storm arrives first.
export function generateWorld(seed, expedition) {
  const rng = makeRng(seed * 7919 + expedition * 104729);
  const used = new Set();
  const plan = ['rocky', 'ice', 'depot', 'rocky', 'ocean', 'gas', 'ice', 'ruins',
                'rocky', 'depot', 'ocean', 'gas', 'anomaly', 'ruins'];
  const bodies = [];
  let guard = 0;
  while (bodies.length < plan.length && guard++ < 4000) {
    const kind = plan[bodies.length];
    const spread = bodies.length / plan.length;
    const x = range(rng, 800 + spread * 2600, 1250 + spread * 3050);
    const y = range(rng, 260, WORLD_H - 260);
    if (bodies.some(b => dist(x, y, b.x, b.y) < 430)) continue;
    const homeDist = dist(x, y, HOME.x, HOME.y);
    const base = 55 + Math.round(homeDist / 26);
    const value = Math.round(base * (kind === 'anomaly' ? 2.1 : kind === 'ruins' ? 1.6 : kind === 'ocean' ? 1.3 : 1));
    bodies.push({
      id: bodies.length,
      kind,
      name: kind === 'depot'
        ? 'Cache Buoy ' + (bodies.filter(b => b.kind === 'depot').length + 1)
        : bodyName(rng, used),
      x, y,
      r: kind === 'gas' ? range(rng, 64, 84) : kind === 'anomaly' ? 34 : range(rng, 36, 56),
      hue: BODY_KINDS[kind].hue + range(rng, -14, 14),
      ring: kind === 'gas' || rng() < 0.22,
      moons: kind === 'gas' ? 2 : (rng() < 0.35 ? 1 : 0),
      value,
      scanned: false,
      charted: false,
      chartProgress: 0,
      wobble: range(rng, 0, Math.PI * 2),
      artSeed: Math.floor(rng() * 1e9),
    });
  }

  const rocks = [];
  for (let i = 0; i < 95; i++) {
    // Keep the launch lane east of home clear so the first thrust is clean.
    let rx = 0, ry = 0, tries = 0;
    do {
      rx = range(rng, 120, WORLD_W - 120);
      ry = range(rng, 120, WORLD_H - 120);
      tries++;
    } while (tries < 30 && (dist(rx, ry, HOME.x, HOME.y) < 340 ||
             (rx > HOME.x && rx < HOME.x + 520 && Math.abs(ry - HOME.y) < 90) ||
             bodies.some(b => dist(rx, ry, b.x, b.y) < b.r + 60)));
    rocks.push({
      x: rx, y: ry,
      r: range(rng, 9, 26),
      vx: range(rng, -9, 9),
      vy: range(rng, -9, 9),
      spin: range(rng, -0.8, 0.8),
      angle: range(rng, 0, Math.PI * 2),
      seed: Math.floor(rng() * 1e9),
    });
  }

  // Nebula clouds carry their own lobe layout so the backdrop painter
  // can draw layered, filamented gas instead of one flat wash.
  const nebulae = [];
  for (let i = 0; i < 9; i++) {
    const lobes = [];
    const lobeCount = 5 + Math.floor(rng() * 3);
    for (let j = 0; j < lobeCount; j++) {
      lobes.push({
        dx: range(rng, -0.45, 0.45),
        dy: range(rng, -0.32, 0.32),
        rr: range(rng, 0.3, 0.62),
        a: range(rng, 0.16, 0.34),
      });
    }
    nebulae.push({
      x: range(rng, 0, WORLD_W), y: range(rng, 0, WORLD_H),
      r: range(rng, 380, 820),
      hue: pick(rng, [222, 262, 318, 174, 199, 282]),
      lobes,
      seed: Math.floor(rng() * 1e9),
    });
  }

  const stars = [];
  for (let i = 0; i < 620; i++) {
    stars.push({
      x: range(rng, 0, WORLD_W), y: range(rng, 0, WORLD_H),
      s: range(rng, 0.6, 2.4), layer: i % 3,
      hue: pick(rng, [0, 0, 210, 45, 265]),
      tw: range(rng, 0, Math.PI * 2),
    });
  }

  const galaxies = [];
  for (let i = 0; i < 4; i++) {
    galaxies.push({
      x: range(rng, 300, WORLD_W - 300), y: range(rng, 200, WORLD_H - 200),
      r: range(rng, 60, 130), tilt: range(rng, -0.7, 0.7),
      hue: pick(rng, [210, 265, 190]),
    });
  }

  return { bodies, rocks, nebulae, stars, galaxies, seed, expedition };
}

// The storm front starts east of the chart and eats its way home.
// missionSeconds is how long until it reaches the home station.
export function makeStorm(expedition) {
  const missionSeconds = Math.max(150, 255 - expedition * 18);
  return {
    frontX: WORLD_W + 240,
    missionSeconds,
    elapsed: 0,
    speed: (WORLD_W + 240 - HOME.x) / missionSeconds,
  };
}

export function stormTimeLeft(storm) {
  return Math.max(0, storm.missionSeconds - storm.elapsed);
}
