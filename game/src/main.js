// main.js — the game loop and screens: title, flight, refit, mission
// complete and game over. Wires ship, scanner, log, HUD, audio and input.
import { CONFIG, STAGES, UPGRADES, WORLDS } from './config.js';
import { createSector, updateAsteroids, worldById } from './world.js';
import { createShip, updateShip, damageShip, refuelShip, shipSpeed } from './ship.js';
import { createScanner, tryStartScan, updateScanner, scoopHelium3, nearestScannable } from './scan.js';
import { createLog, addDiscovery, addNote, clockString } from './log.js';
import { drawScene } from './render.js';
import {
  drawTopBar, drawObjective, drawLogPanel, drawMinimap, drawHints,
  drawBanner, drawStarChartOverlay,
} from './hud.js';
import {
  createAudio, ensureAudio, setThrustSound, playScanPing,
  playDiscoveryChime, playDockClunk, playAlarm,
} from './audio.js';
import { createInput, autopilotSteer } from './input.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = CONFIG.viewWidth * dpr;
  canvas.height = CONFIG.viewHeight * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
fitCanvas();
window.addEventListener('resize', fitCanvas);

export function createGame() {
  const sector = createSector(20261204);
  const anchorage = worldById(sector, 'anchorage');
  const ship = createShip(anchorage.x + 120, anchorage.y);
  return {
    sector,
    ship,
    scanner: createScanner(),
    log: createLog(),
    audio: createAudio(),
    input: createInput(canvas),
    camera: {
      x: Math.max(0, Math.min(CONFIG.worldWidth - CONFIG.viewWidth, ship.x - CONFIG.viewWidth / 2)),
      y: Math.max(0, Math.min(CONFIG.worldHeight - CONFIG.viewHeight, ship.y - CONFIG.viewHeight / 2)),
    },
    screen: 'title',
    stageIndex: 0,
    clockLeft: CONFIG.missionClockSeconds,
    discoveries: [],
    probeRecovered: false,
    veilMapped: false,
    returnedHome: false,
    banner: null,
    autopilot: null,
    chartOpen: false,
    dockable: null,
    nearestWorld: null,
    upgrades: { tank: false, scanner: false, engine: false },
    finalStats: null,
    gameOverReason: '',
    now: 0,
    frozen: false,
    lastAlarm: 0,
  };
}

let game = createGame();

// A ?shot= preset freezes the frame: the screenshot shows exactly that state.
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
if (shotName) {
  applyShot(game, shotName);
  game.frozen = true;
}
// Local play-test hook only: ?debug=1 exposes the game object so an
// automated driver can assert on state. Never used by the game itself.
if (params.get('debug') === '1') window.__kestrel = game;

function showBanner(title, sub, seconds = 3.2) {
  game.banner = { title, sub, until: game.now + seconds };
}

function stageComplete() {
  const finished = STAGES[game.stageIndex];
  game.stageIndex += 1;
  playDiscoveryChime(game.audio);
  if (game.stageIndex >= STAGES.length) {
    game.finalStats = {
      worlds: game.discoveries.length,
      helium3: Math.floor(game.ship.helium3),
      credits: game.ship.credits,
      timeLeft: Math.floor(game.clockLeft),
      hull: Math.floor(game.ship.hull),
    };
    game.screen = 'complete';
    return;
  }
  showBanner(`${finished.title} — COMPLETE`, STAGES[game.stageIndex].title, 4);
  addNote(game.log, `${finished.title} complete. Next: ${STAGES[game.stageIndex].objective}`, game.clockLeft);
}

function dockAt(world) {
  const ship = game.ship;
  ship.dockedAt = world.id;
  ship.vx = 0;
  ship.vy = 0;
  ship.autopilotOff = true;
  game.autopilot = null;
  playDockClunk(game.audio);
  if (world.id === 'anchorage') {
    showBanner('DOCKED — HALCYON ANCHORAGE', 'Refuelling · hull patched · refit open', 3);
    if (game.stageIndex > 0 && STAGES[game.stageIndex - 1].done(game)) game.screen = 'refit';
  } else if (world.id === 'meridian') {
    if (game.stageIndex === 1 && !game.probeRecovered) {
      game.probeRecovered = true;
      ship.credits += CONFIG.probeCredits;
      addNote(game.log, 'Lost probe recovered from VSS MERIDIAN. +120 CR.', game.clockLeft);
      showBanner('PROBE RECOVERED', 'The lost probe is aboard · +120 CR', 3.5);
      playDiscoveryChime(game.audio);
    } else {
      showBanner('DOCKED — VSS MERIDIAN', 'Dark corridors. Nothing else aboard.', 2.5);
    }
  }
}

function updatePlay(dt) {
  const ship = game.ship;
  const input = game.input;
  // Star chart toggle.
  if (input.chartPressed) {
    input.chartPressed = false;
    game.chartOpen = !game.chartOpen;
    ensureAudio(game.audio);
  }
  if (game.chartOpen) {
    handleChartClick();
    return;
  }
  // Click plots an autopilot course (a world snaps to its centre).
  if (input.click) {
    const wx = input.click.x + game.camera.x;
    const wy = input.click.y + game.camera.y;
    let target = { x: wx, y: wy };
    for (const w of game.sector.worlds) {
      if (Math.hypot(w.x - wx, w.y - wy) < w.radius + 40) target = { x: w.x, y: w.y };
    }
    game.autopilot = target;
    ship.dockedAt = null;
    input.click = null;
    ensureAudio(game.audio);
  }
  // Scan request.
  if (input.scanPressed) {
    input.scanPressed = false;
    ensureAudio(game.audio);
    if (tryStartScan(game.scanner, game.sector, ship, game.upgrades)) playScanPing(game.audio);
  }
  // Dock request.
  if (input.dockPressed) {
    input.dockPressed = false;
    ensureAudio(game.audio);
    if (game.dockable) dockAt(game.dockable);
  }
  // Autopilot steers; manual keys override it.
  let steer = { thrust: false, left: false, right: false, brake: false };
  if (game.autopilot && !ship.dockedAt) {
    steer = autopilotSteer(ship, game.autopilot, dt);
    if (steer.done) game.autopilot = null;
  }
  const manual = input.thrust || input.left || input.right || input.brake;
  const eff = manual
    ? { thrust: input.thrust, left: input.left, right: input.right, brake: input.brake }
    : steer;
  updateShip(ship, eff, game.upgrades, dt);
  updateAsteroids(game.sector, dt);
  updateScanner(game.scanner, game.sector, ship, game.upgrades, dt);
  if (game.scanner.justFinished) {
    const world = game.scanner.justFinished;
    ship.credits += CONFIG.discoveryCredits;
    game.discoveries.push(world);
    addDiscovery(game.log, world, game.clockLeft, CONFIG.discoveryCredits);
    showBanner(`NEW DISCOVERY — ${world.name}`, `${world.scanText} · +${CONFIG.discoveryCredits} CR`, 3.5);
    playDiscoveryChime(game.audio);
    if (world.id === 'veil') game.veilMapped = true;
  }
  // Scooping helium-3 at Aurelion.
  const scooped = scoopHelium3(ship, game.sector, dt);
  if (scooped > 0 && Math.floor(ship.helium3) % 10 === 0 && ship.helium3 > 0) {
    // Quiet milestone note, not every frame.
  }
  // Docked at base: refuel and patch hull.
  if (ship.dockedAt === 'anchorage') refuelShip(ship, dt);
  // Nearest world for hints and docking.
  game.nearestWorld = nearestScannable(game.sector, ship, game.upgrades);
  game.dockable = null;
  for (const w of game.sector.worlds) {
    const d = Math.hypot(w.x - ship.x, w.y - ship.y) - w.radius;
    if (d < CONFIG.dockRange && (w.id === 'anchorage' || w.id === 'meridian')) game.dockable = w;
  }
  // Hazards: asteroid hits and the star's flare zone.
  for (const a of game.sector.asteroids) {
    if (Math.hypot(a.x - ship.x, a.y - ship.y) < a.r + CONFIG.shipRadius) {
      if (damageShip(ship, CONFIG.asteroidDamage, game.now)) {
        playAlarm(game.audio);
        showBanner('HULL HIT — ASTEROID', `Hull ${Math.floor(ship.hull)}% · steer clear of the belt`, 2);
        ship.vx = -ship.vx * 0.4;
        ship.vy = -ship.vy * 0.4;
      }
    }
  }
  const starDist = Math.hypot(game.sector.star.x - ship.x, game.sector.star.y - ship.y);
  if (starDist < CONFIG.flareRadius) {
    ship.hull = Math.max(0, ship.hull - CONFIG.flareDamagePerSecond * dt);
    if (game.now - game.lastAlarm > 2) {
      game.lastAlarm = game.now;
      playAlarm(game.audio);
      showBanner('FLARE ZONE', 'Solar flares are eating the hull — pull away', 2);
    }
  }
  // Mission clock.
  game.clockLeft -= dt;
  if (game.banner && game.now > game.banner.until) game.banner = null;
  // Stage progression.
  if (game.stageIndex < STAGES.length && STAGES[game.stageIndex].done(game)) {
    if (game.stageIndex === 2 && !game.returnedHome) {
      // Stage 3 needs the return docking; handled below.
    } else stageComplete();
  }
  if (game.stageIndex === 2 && game.veilMapped && ship.dockedAt === 'anchorage') {
    game.returnedHome = true;
    stageComplete();
  }
  // Lose conditions.
  if (ship.hull <= 0) return endGame('Hull breached. The Kestrel drifts dark among the rocks.');
  if (ship.fuel <= 0 && shipSpeed(ship) < 6 && !ship.dockedAt) {
    return endGame('Out of fuel, adrift in the Reach. The log ends here.');
  }
  if (game.clockLeft <= 0) return endGame('The mission clock ran out before the Reach was charted.');
  setThrustSound(game.audio, ship.thrustLevel);
  // Camera follows the ship.
  game.camera.x = Math.max(0, Math.min(CONFIG.worldWidth - CONFIG.viewWidth, ship.x - CONFIG.viewWidth / 2));
  game.camera.y = Math.max(0, Math.min(CONFIG.worldHeight - CONFIG.viewHeight, ship.y - CONFIG.viewHeight / 2));
}

function handleChartClick() {
  const input = game.input;
  if (!input.click) return;
  const mapW = 900;
  const mapH = 620;
  const ox = (CONFIG.viewWidth - mapW) / 2;
  const oy = 110;
  const wx = ((input.click.x - ox) / mapW) * CONFIG.worldWidth;
  const wy = ((input.click.y - oy) / mapH) * CONFIG.worldHeight;
  let target = { x: wx, y: wy };
  for (const w of game.sector.worlds) {
    if (Math.hypot(w.x - wx, w.y - wy) < 90) target = { x: w.x, y: w.y };
  }
  game.autopilot = target;
  game.ship.dockedAt = null;
  game.chartOpen = false;
  input.click = null;
}

function endGame(reason) {
  game.gameOverReason = reason;
  game.finalStats = {
    worlds: game.discoveries.length,
    helium3: Math.floor(game.ship.helium3),
    credits: game.ship.credits,
    timeLeft: Math.max(0, Math.floor(game.clockLeft)),
    hull: Math.floor(game.ship.hull),
  };
  game.screen = 'gameover';
  setThrustSound(game.audio, 0);
}

// ---- Screens ---------------------------------------------------------------

function drawTitle() {
  drawScene(ctx, game, game.now);
  ctx.fillStyle = 'rgba(3, 6, 12, 0.72)';
  ctx.fillRect(0, 0, CONFIG.viewWidth, CONFIG.viewHeight);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#19b8a6';
  ctx.font = '700 15px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('A SURVEY EXPEDITION IN THE UNCHARTED SECTOR', CONFIG.viewWidth / 2, 150);
  ctx.fillStyle = '#f2f7ff';
  ctx.font = '700 54px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('STARLIGHT CARTOGRAPHER', CONFIG.viewWidth / 2, 215);
  ctx.fillStyle = '#ffd76b';
  ctx.font = '700 26px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('THE VERMILION REACH', CONFIG.viewWidth / 2, 255);
  ctx.fillStyle = '#dfe9f5';
  ctx.font = '16px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Pilot the survey skiff Kestrel. Chart five worlds, mind your fuel,', CONFIG.viewWidth / 2, 305);
  ctx.fillText('recover the lost probe, map the anomaly — and bring the log home.', CONFIG.viewWidth / 2, 330);
  ctx.fillStyle = '#9fc3e8';
  ctx.font = '14px "Segoe UI", system-ui, sans-serif';
  const lines = [
    'WASD / arrows — thrust and turn · S — brake · SPACE — scan a nearby world',
    'E — dock at a station · M — star chart · click — plot an autopilot course',
    'Fuel burns on thrust — refuel at Halcyon Anchorage, scoop helium-3 at Aurelion',
    'STAGE 1 chart 3 worlds · STAGE 2 recover the probe · STAGE 3 map the anomaly',
  ];
  lines.forEach((line, i) => ctx.fillText(line, CONFIG.viewWidth / 2, 400 + i * 26));
  ctx.fillStyle = '#7dffb0';
  ctx.font = '700 20px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(game.now % 1 < 0.7 ? 'CLICK OR PRESS ENTER TO LAUNCH' : '', CONFIG.viewWidth / 2, 560);
  ctx.fillStyle = '#8fa8c4';
  ctx.font = '12px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('An original game — art, names and sounds made for this expedition. No network, no assets but code.', CONFIG.viewWidth / 2, 620);
}

function drawRefit() {
  drawScene(ctx, game, game.now);
  ctx.fillStyle = 'rgba(3, 6, 12, 0.82)';
  ctx.fillRect(0, 0, CONFIG.viewWidth, CONFIG.viewHeight);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f2f7ff';
  ctx.font = '700 34px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('REFIT — HALCYON ANCHORAGE', CONFIG.viewWidth / 2, 120);
  ctx.fillStyle = '#ffd76b';
  ctx.font = '700 18px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`CREDITS: ${game.ship.credits} CR`, CONFIG.viewWidth / 2, 155);
  ctx.textAlign = 'left';
  game.refitButtons = [];
  UPGRADES.forEach((u, i) => {
    const y = 200 + i * 110;
    const owned = game.upgrades[u.id];
    const afford = game.ship.credits >= u.cost;
    ctx.fillStyle = 'rgba(8, 14, 26, 0.9)';
    ctx.fillRect(340, y, 600, 88);
    ctx.strokeStyle = owned ? '#7dffb0' : afford ? '#19b8a6' : 'rgba(180, 200, 230, 0.3)';
    ctx.lineWidth = 2;
    ctx.strokeRect(341, y + 1, 598, 86);
    ctx.font = '700 18px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#f2f7ff';
    ctx.fillText(`${i + 1}. ${u.name}`, 366, y + 34);
    ctx.font = '14px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#9fc3e8';
    ctx.fillText(u.desc, 366, y + 60);
    ctx.textAlign = 'right';
    ctx.font = '700 16px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = owned ? '#7dffb0' : afford ? '#ffd76b' : '#8fa8c4';
    ctx.fillText(owned ? 'INSTALLED ✓' : `${u.cost} CR`, 914, y + 34);
    ctx.textAlign = 'left';
    game.refitButtons.push({ x: 340, y, w: 600, h: 88, id: u.id });
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#7dffb0';
  ctx.font = '700 18px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('ENTER — CONTINUE THE EXPEDITION', CONFIG.viewWidth / 2, 560);
  ctx.fillStyle = '#8fa8c4';
  ctx.font = '13px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Next: ' + STAGES[game.stageIndex].objective, CONFIG.viewWidth / 2, 590);
}

function drawEndScreen(complete) {
  drawScene(ctx, game, game.now);
  ctx.fillStyle = 'rgba(3, 6, 12, 0.8)';
  ctx.fillRect(0, 0, CONFIG.viewWidth, CONFIG.viewHeight);
  ctx.textAlign = 'center';
  ctx.fillStyle = complete ? '#ffd76b' : '#ff5a3c';
  ctx.font = '700 40px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(complete ? 'MISSION COMPLETE' : 'EXPEDITION LOST', CONFIG.viewWidth / 2, 110);
  ctx.fillStyle = '#f2f7ff';
  ctx.font = '20px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(
    complete ? 'The Vermilion Reach is charted. The log is home.' : game.gameOverReason,
    CONFIG.viewWidth / 2, 150);
  const s = game.finalStats;
  ctx.font = '700 18px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#eaf2fb';
  ctx.fillText(
    `Worlds charted ${s.worlds} / 5   ·   Helium-3 ${s.helium3}   ·   Credits ${s.credits} CR   ·   Clock left ${clockString(s.timeLeft)}   ·   Hull ${s.hull}%`,
    CONFIG.viewWidth / 2, 195);
  // The full discovery log, centred.
  ctx.fillStyle = 'rgba(8, 14, 26, 0.9)';
  ctx.fillRect(340, 225, 600, 380);
  ctx.strokeStyle = 'rgba(180, 200, 230, 0.35)';
  ctx.strokeRect(341, 226, 598, 378);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd76b';
  ctx.font = '700 14px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('DISCOVERY LOG', 366, 255);
  ctx.font = '13px "Segoe UI", system-ui, sans-serif';
  let yy = 282;
  for (const e of game.log.entries) {
    ctx.fillStyle = '#7dffb0';
    ctx.fillText(`[${e.time}] ${e.name}`, 366, yy);
    ctx.fillStyle = '#dfe9f5';
    ctx.font = '12px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(e.text, 366, yy + 16);
    yy += 36;
    ctx.font = '13px "Segoe UI", system-ui, sans-serif';
    if (yy > 580) break;
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = '#7dffb0';
  ctx.font = '700 18px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('PRESS R TO FLY AGAIN', CONFIG.viewWidth / 2, 650);
}

function buyUpgrade(id) {
  const u = UPGRADES.find((x) => x.id === id);
  if (!u || game.upgrades[id] || game.ship.credits < u.cost) return;
  game.ship.credits -= u.cost;
  game.upgrades[id] = true;
  if (id === 'tank') {
    game.ship.fuelMax += 50;
    game.ship.fuel += 50;
  }
  playDiscoveryChime(game.audio);
}

function handleScreenKeys(e) {
  if (game.screen === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
    game.screen = 'play';
    ensureAudio(game.audio);
    showBanner('STAGE 1 — CHART THREE WORLDS', 'Scan any 3 worlds · watch your fuel', 4);
  } else if (game.screen === 'refit') {
    if (e.code === 'Enter' || e.code === 'Space') {
      game.screen = 'play';
      game.ship.dockedAt = null;
    }
    if (e.code === 'Digit1') buyUpgrade('tank');
    if (e.code === 'Digit2') buyUpgrade('scanner');
    if (e.code === 'Digit3') buyUpgrade('engine');
  } else if ((game.screen === 'complete' || game.screen === 'gameover') && e.code === 'KeyR') {
    const audio = game.audio;
    game = createGame();
    game.audio = audio;
  }
}

window.addEventListener('keydown', handleScreenKeys);
canvas.addEventListener('mousedown', () => {
  ensureAudio(game.audio);
  if (game.screen === 'title') {
    game.screen = 'play';
    showBanner('STAGE 1 — CHART THREE WORLDS', 'Scan any 3 worlds · watch your fuel', 4);
  } else if (game.screen === 'refit' && game.input.click) {
    const c = game.input.click;
    for (const b of game.refitButtons || []) {
      if (c.x >= b.x && c.x <= b.x + b.w && c.y >= b.y && c.y <= b.y + b.h) buyUpgrade(b.id);
    }
    game.input.click = null;
  } else if ((game.screen === 'complete' || game.screen === 'gameover') && game.input.click) {
    const audio = game.audio;
    game = createGame();
    game.audio = audio;
    game.input.click = null;
  }
});

// ---- Loop ------------------------------------------------------------------

let last = performance.now();
function frame(nowMs) {
  const dt = Math.min(0.05, (nowMs - last) / 1000);
  last = nowMs;
  game.now += dt;
  if (!game.frozen) {
    if (game.screen === 'play') updatePlay(dt);
  }
  if (game.screen === 'play') {
    drawScene(ctx, game, game.now);
    drawTopBar(ctx, game);
    drawObjective(ctx, game);
    drawLogPanel(ctx, game);
    drawMinimap(ctx, game);
    drawHints(ctx, game);
    drawBanner(ctx, game);
    if (game.chartOpen) drawStarChartOverlay(ctx, game);
  } else if (game.screen === 'title') {
    drawTitle();
  } else if (game.screen === 'refit') {
    drawRefit();
  } else if (game.screen === 'complete') {
    drawEndScreen(true);
  } else if (game.screen === 'gameover') {
    drawEndScreen(false);
  }
  statusEl.textContent = game.screen === 'play'
    ? `${STAGES[game.stageIndex].title} — fuel ${Math.floor(game.ship.fuel)}, hull ${Math.floor(game.ship.hull)}%, clock ${clockString(game.clockLeft)}`
    : game.screen;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
