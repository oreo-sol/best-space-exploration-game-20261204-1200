// ship.js — the survey skiff Kestrel: Newtonian thrust and drift, fuel burn,
// hull damage, docking and helium-3 scooping. One job: move the ship.
import { CONFIG } from './config.js';

export function createShip(x, y) {
  return {
    x, y, vx: 0, vy: 0, angle: -Math.PI / 2,
    fuel: CONFIG.fuelMax, fuelMax: CONFIG.fuelMax,
    hull: CONFIG.hullMax,
    helium3: 0, credits: 0,
    thrusting: false, thrustLevel: 0,
    dockedAt: null, invulnerableUntil: 0,
  };
}

export function shipSpeed(ship) {
  return Math.hypot(ship.vx, ship.vy);
}

export function updateShip(ship, input, upgrades, dt) {
  const thrust = CONFIG.thrustAccel * (upgrades.engine ? 1.35 : 1);
  ship.thrusting = false;
  ship.thrustLevel = 0;
  if (ship.dockedAt) return;
  if (input.left) ship.angle -= CONFIG.rotateSpeed * dt;
  if (input.right) ship.angle += CONFIG.rotateSpeed * dt;
  if (input.thrust && ship.fuel > 0) {
    ship.vx += Math.cos(ship.angle) * thrust * dt;
    ship.vy += Math.sin(ship.angle) * thrust * dt;
    ship.fuel = Math.max(0, ship.fuel - CONFIG.fuelBurnPerSecond * dt);
    ship.thrusting = true;
    ship.thrustLevel = 1;
  }
  if (input.brake) {
    const sp = shipSpeed(ship);
    if (sp > 4) {
      const f = Math.min(CONFIG.brakeAccel * dt, sp) / sp;
      ship.vx -= ship.vx * f;
      ship.vy -= ship.vy * f;
    }
  }
  // Drag keeps the drift readable instead of endless.
  const dragFactor = Math.exp(-CONFIG.drag * dt);
  ship.vx *= dragFactor;
  ship.vy *= dragFactor;
  const sp = shipSpeed(ship);
  if (sp > CONFIG.maxSpeed) {
    ship.vx = (ship.vx / sp) * CONFIG.maxSpeed;
    ship.vy = (ship.vy / sp) * CONFIG.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // Soft world edge: bounce back in, never lost off the chart.
  const m = 30;
  if (ship.x < m) { ship.x = m; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > CONFIG.worldWidth - m) { ship.x = CONFIG.worldWidth - m; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < m) { ship.y = m; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > CONFIG.worldHeight - m) { ship.y = CONFIG.worldHeight - m; ship.vy = -Math.abs(ship.vy) * 0.5; }
}

export function damageShip(ship, amount, now) {
  if (now < ship.invulnerableUntil) return false;
  ship.hull = Math.max(0, ship.hull - amount);
  ship.invulnerableUntil = now + 0.9;
  return true;
}

export function refuelShip(ship, dt) {
  ship.fuel = Math.min(ship.fuelMax, ship.fuel + CONFIG.refuelPerSecond * dt);
  ship.hull = Math.min(CONFIG.hullMax, ship.hull + 6 * dt);
}
