// config.js — every number that tunes STARLIGHT CARTOGRAPHER lives here:
// the sector, its worlds, the three mission stages and the refit upgrades.
export const CONFIG = {
  worldWidth: 4200,
  worldHeight: 3200,
  viewWidth: 1280,
  viewHeight: 800,
  shipRadius: 14,
  thrustAccel: 260,
  rotateSpeed: 3.4,
  brakeAccel: 180,
  drag: 0.35,
  maxSpeed: 420,
  fuelMax: 100,
  fuelBurnPerSecond: 7.5,
  hullMax: 100,
  missionClockSeconds: 720,
  scanRange: 230,
  scanRangeUpgraded: 360,
  scanSeconds: 1.4,
  dockRange: 110,
  scoopRange: 300,
  asteroidDamage: 12,
  flareRadius: 300,
  flareDamagePerSecond: 5,
  refuelPerSecond: 26,
  probeCredits: 120,
  discoveryCredits: 60,
};

export const WORLDS = [
  {
    id: 'anchorage', name: 'HALCYON ANCHORAGE', kind: 'station',
    x: 260, y: 1600, radius: 46, color: '#8fd0ff', accent: '#d8f0ff',
    blurb: 'Home base. Refuel here, refit between stages.',
    scanText: 'Anchorage beacon locked. Tank topped, hull patched.',
  },
  {
    id: 'pyrrhos', name: 'PYRRHOS', kind: 'ember',
    x: 1350, y: 620, radius: 74, color: '#ff7a2f', accent: '#ffc46b',
    blurb: 'Ember world. Rivers of cooling lava under a sulphur sky.',
    scanText: 'Lava channels mapped. Surface 612 K — no landing, chart only.',
  },
  {
    id: 'glaciem', name: 'GLACIEM', kind: 'ice',
    x: 2650, y: 520, radius: 58, color: '#bfe8ff', accent: '#ffffff',
    blurb: 'Ice moon. A frozen ocean hides a warm current below.',
    scanText: 'Subsurface ocean confirmed. Thermal vents at the south pole.',
  },
  {
    id: 'aurelion', name: 'AURELION', kind: 'gas',
    x: 3450, y: 1500, radius: 118, color: '#e8b64c', accent: '#f7e0a0',
    blurb: 'Ringed gas giant. Scoop helium-3 from its upper clouds.',
    scanText: 'Helium-3 scooped from the cloud tops. Tanks singing.',
    ring: true,
  },
  {
    id: 'meridian', name: 'VSS MERIDIAN', kind: 'derelict',
    x: 950, y: 2650, radius: 52, color: '#9aa7b5', accent: '#e8eef2',
    blurb: 'Derelict survey ship, dark for eleven years. The lost probe is aboard.',
    scanText: 'Wreck surveyed. The lost probe is intact in the cargo bay.',
  },
  {
    id: 'veil', name: 'THE VERMILION VEIL', kind: 'anomaly',
    x: 3500, y: 2750, radius: 88, color: '#c65df0', accent: '#f0b6ff',
    blurb: 'A violet anomaly that bends starlight. Chart it last.',
    scanText: 'Anomaly mapped. It hums at 432 Hz and bends the light around it.',
  },
];

export const STAGES = [
  {
    id: 'chart', title: 'STAGE 1 — CHART THREE WORLDS',
    objective: 'Scan any 3 of the 5 chartable worlds.',
    done: (g) => g.discoveries.filter((d) => d.kind !== 'station').length >= 3,
  },
  {
    id: 'probe', title: 'STAGE 2 — RECOVER THE LOST PROBE',
    objective: 'Dock at the derelict VSS MERIDIAN (E) and bring the probe home.',
    done: (g) => g.probeRecovered,
  },
  {
    id: 'veil', title: 'STAGE 3 — MAP THE ANOMALY',
    objective: 'Scan THE VERMILION VEIL, then dock at Halcyon Anchorage.',
    done: (g) => g.veilMapped && g.returnedHome,
  },
];

export const UPGRADES = [
  { id: 'tank', name: 'AUXILIARY TANK', cost: 150, desc: '+50 max fuel. Fly further between refuels.' },
  { id: 'scanner', name: 'LONG-RANGE SCANNER', cost: 120, desc: 'Scan range 230 → 360. Chart worlds from safer distance.' },
  { id: 'engine', name: 'ION DRIVE TUNE', cost: 120, desc: '+35% thrust. Cross the Reach in less time.' },
];
