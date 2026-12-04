// world.js — builds the Vermilion Reach: a seeded starfield, nebula clouds,
// the sector star and its flare zone, the asteroid belt, and the six sites.
import { CONFIG, WORLDS } from './config.js';

// mulberry32: small deterministic PRNG so the sector looks the same every run.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createSector(seed) {
  const rand = mulberry32(seed);
  const stars = [];
  for (let i = 0; i < 520; i++) {
    stars.push({
      x: rand() * CONFIG.worldWidth,
      y: rand() * CONFIG.worldHeight,
      r: 0.6 + rand() * 1.7,
      tw: rand() * Math.PI * 2,
      warm: rand() < 0.22,
    });
  }
  const nebulae = [];
  const nebulaColors = ['#3b2a6e', '#173a5e', '#5e1f3a', '#1d4a3a', '#4a2a10'];
  for (let i = 0; i < 9; i++) {
    nebulae.push({
      x: rand() * CONFIG.worldWidth,
      y: rand() * CONFIG.worldHeight,
      r: 320 + rand() * 420,
      color: nebulaColors[i % nebulaColors.length],
    });
  }
  const asteroids = [];
  for (let i = 0; i < 46; i++) {
    const angle = rand() * Math.PI * 2;
    const beltX = 1500 + rand() * 1400;
    const beltY = 2050 + rand() * 750;
    asteroids.push({
      x: beltX, y: beltY,
      r: 9 + rand() * 22,
      vx: Math.cos(angle) * (6 + rand() * 14),
      vy: Math.sin(angle) * (6 + rand() * 14),
      rot: rand() * Math.PI * 2,
      spin: (rand() - 0.5) * 0.9,
      jag: 0.7 + rand() * 0.6,
    });
  }
  return {
    seed,
    stars,
    nebulae,
    asteroids,
    worlds: WORLDS.map((w) => ({ ...w, charted: false })),
    // The sector star sits mid-map; its flare zone punishes greedy shortcuts.
    star: { x: 2050, y: 1500, radius: 120 },
    belt: { x: 1500, y: 2050, w: 1400, h: 750 },
  };
}

export function worldById(sector, id) {
  return sector.worlds.find((w) => w.id === id);
}

export function updateAsteroids(sector, dt) {
  for (const a of sector.asteroids) {
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    a.rot += a.spin * dt;
    if (a.x < 1500) a.x = 2900;
    if (a.x > 2900) a.x = 1500;
    if (a.y < 2050) a.y = 2800;
    if (a.y > 2800) a.y = 2050;
  }
}
