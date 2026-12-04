// scan.js — the survey scanner: lock a world in range, hold the scan,
// and the discovery lands in the log with credits and helium-3.
import { CONFIG } from './config.js';

export function createScanner() {
  return { target: null, progress: 0, active: false, justFinished: null };
}

export function scanRange(upgrades) {
  return upgrades.scanner ? CONFIG.scanRangeUpgraded : CONFIG.scanRange;
}

export function nearestScannable(sector, ship, upgrades) {
  const range = scanRange(upgrades);
  let best = null;
  let bestDist = Infinity;
  for (const w of sector.worlds) {
    if (w.charted) continue;
    const d = Math.hypot(w.x - ship.x, w.y - ship.y) - w.radius;
    if (d < range && d < bestDist) { best = w; bestDist = d; }
  }
  return best;
}

export function updateScanner(scanner, sector, ship, upgrades, dt) {
  scanner.justFinished = null;
  if (!scanner.active || !scanner.target) return;
  const target = scanner.target;
  const d = Math.hypot(target.x - ship.x, target.y - ship.y) - target.radius;
  if (d > scanRange(upgrades) + 40 || target.charted) {
    scanner.active = false;
    scanner.target = null;
    scanner.progress = 0;
    return;
  }
  scanner.progress += dt / CONFIG.scanSeconds;
  if (scanner.progress >= 1) {
    scanner.active = false;
    scanner.target = null;
    scanner.progress = 0;
    target.charted = true;
    scanner.justFinished = target;
  }
}

export function tryStartScan(scanner, sector, ship, upgrades) {
  if (scanner.active) return false;
  const target = nearestScannable(sector, ship, upgrades);
  if (!target) return false;
  scanner.target = target;
  scanner.progress = 0;
  scanner.active = true;
  return true;
}

// Scooping helium-3: hold position in Aurelion's cloud tops.
export function scoopHelium3(ship, sector, dt) {
  const giant = sector.worlds.find((w) => w.id === 'aurelion');
  if (!giant) return 0;
  const d = Math.hypot(giant.x - ship.x, giant.y - ship.y);
  if (d < giant.radius + CONFIG.scoopRange && d > giant.radius + 20) {
    const gained = 4 * dt;
    ship.helium3 += gained;
    return gained;
  }
  return 0;
}
