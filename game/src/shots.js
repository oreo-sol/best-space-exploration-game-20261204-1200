// shots.js — ?shot= preset states, rendered by the game's own code so the
// screenshots are honest renders: title, mid-flight exploration, a scan
// landing on a discovery, and the mission-complete screen.
import { CONFIG } from './config.js';
import { addDiscovery, addNote } from './log.js';
import { worldById } from './world.js';

function seedLog(game) {
  const pyrrhos = worldById(game.sector, 'pyrrhos');
  const glaciem = worldById(game.sector, 'glaciem');
  const aurelion = worldById(game.sector, 'aurelion');
  pyrrhos.charted = true;
  glaciem.charted = true;
  aurelion.charted = true;
  addDiscovery(game.log, pyrrhos, 492, 60);
  addDiscovery(game.log, glaciem, 445, 60);
  addDiscovery(game.log, aurelion, 388, 60);
  addNote(game.log, 'Helium-3 scooped at Aurelion — 42 units in the tanks.', 388);
  game.discoveries = [pyrrhos, glaciem, aurelion];
  game.ship.helium3 = 42;
  game.ship.credits = 310;
}

function centerCameraOnShip(game) {
  game.camera.x = Math.max(0, Math.min(CONFIG.worldWidth - CONFIG.viewWidth, game.ship.x - CONFIG.viewWidth / 2));
  game.camera.y = Math.max(0, Math.min(CONFIG.worldHeight - CONFIG.viewHeight, game.ship.y - CONFIG.viewHeight / 2));
}

export function applyShot(game, name) {
  const ship = game.ship;
  if (name === 'start') {
    game.screen = 'title';
    centerCameraOnShip(game);
    // Lift the Anchorage clear of the title text block.
    game.camera.y = Math.min(CONFIG.worldHeight - CONFIG.viewHeight, game.camera.y + 100);
    return;
  }
  if (name === 'explore') {
    game.screen = 'play';
    game.stageIndex = 1;
    // Park the Kestrel just off Pyrrhos so ship + ember world share the frame.
    ship.x = 1560; ship.y = 760;
    ship.vx = 55; ship.vy = -30;
    ship.angle = -2.5;
    ship.thrusting = true;
    ship.fuel = 68;
    ship.hull = 92;
    game.clockLeft = 492;
    seedLog(game);
    game.autopilot = { x: 1350, y: 620 };
    game.banner = null;
    centerCameraOnShip(game);
    return;
  }
  if (name === 'discovery') {
    game.screen = 'play';
    game.stageIndex = 0;
    const pyrrhos = worldById(game.sector, 'pyrrhos');
    ship.x = pyrrhos.x - 260; ship.y = pyrrhos.y + 120;
    ship.vx = 0; ship.vy = 0;
    ship.angle = 0.45;
    ship.fuel = 81;
    ship.hull = 100;
    game.clockLeft = 612;
    game.scanner.active = true;
    game.scanner.target = pyrrhos;
    game.scanner.progress = 0.82;
    game.banner = {
      title: 'NEW DISCOVERY — PYRRHOS',
      sub: 'Ember world charted · +60 CR · lava channels mapped',
      until: game.now + 999,
    };
    game.log.entries.push({
      name: 'PYRRHOS', kind: 'ember',
      text: 'Lava channels mapped. Surface 612 K — no landing, chart only.',
      time: '10:12', reward: 60,
    });
    game.discoveries = [pyrrhos];
    pyrrhos.charted = true;
    game.ship.credits = 60;
    centerCameraOnShip(game);
    return;
  }
  if (name === 'end') {
    game.screen = 'complete';
    game.stageIndex = 2;
    seedLog(game);
    const meridian = worldById(game.sector, 'meridian');
    const veil = worldById(game.sector, 'veil');
    meridian.charted = true;
    veil.charted = true;
    addDiscovery(game.log, meridian, 240, 60);
    addDiscovery(game.log, veil, 96, 60);
    addNote(game.log, 'Lost probe recovered from VSS MERIDIAN. +120 CR.', 240);
    addNote(game.log, 'Anomaly mapped. Returned to Halcyon Anchorage.', 96);
    game.discoveries = [...game.discoveries, meridian, veil];
    game.probeRecovered = true;
    game.veilMapped = true;
    game.returnedHome = true;
    game.ship.helium3 = 58;
    game.ship.credits = 430;
    game.clockLeft = 96;
    game.finalStats = {
      worlds: 5, helium3: 58, credits: 430, timeLeft: 96, hull: 88,
    };
    ship.fuel = 54;
    ship.hull = 88;
    return;
  }
  game.screen = 'play';
}
