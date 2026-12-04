// render.js — draws the sector: starfield, nebulae, the sector star, the
// six worlds (each a place you can read at a glance), the belt, the Kestrel.
import { CONFIG } from './config.js';

function drawNebulae(ctx, sector, cam) {
  for (const n of sector.nebulae) {
    const sx = n.x - cam.x;
    const sy = n.y - cam.y;
    if (sx < -n.r || sx > CONFIG.viewWidth + n.r || sy < -n.r || sy > CONFIG.viewHeight + n.r) continue;
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, n.r);
    g.addColorStop(0, n.color + '55');
    g.addColorStop(1, n.color + '00');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sx, sy, n.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawStars(ctx, sector, cam, time) {
  for (const s of sector.stars) {
    const sx = s.x - cam.x;
    const sy = s.y - cam.y;
    if (sx < -4 || sx > CONFIG.viewWidth + 4 || sy < -4 || sy > CONFIG.viewHeight + 4) continue;
    const twinkle = 0.55 + 0.45 * Math.sin(time * 1.4 + s.tw);
    ctx.fillStyle = s.warm ? `rgba(255, 214, 160, ${twinkle})` : `rgba(220, 232, 255, ${twinkle})`;
    ctx.beginPath();
    ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSectorStar(ctx, sector, cam, time) {
  const sx = sector.star.x - cam.x;
  const sy = sector.star.y - cam.y;
  const pulse = 1 + 0.05 * Math.sin(time * 2);
  const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, 320);
  g.addColorStop(0, 'rgba(255, 190, 90, 0.55)');
  g.addColorStop(0.35, 'rgba(255, 120, 60, 0.16)');
  g.addColorStop(1, 'rgba(255, 120, 60, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(sx, sy, 320, 0, Math.PI * 2);
  ctx.fill();
  // Flare zone ring: the danger line you can see.
  ctx.strokeStyle = 'rgba(255, 110, 60, 0.35)';
  ctx.setLineDash([8, 10]);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(sx, sy, CONFIG.flareRadius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  const core = ctx.createRadialGradient(sx - 18, sy - 18, 4, sx, sy, sector.star.radius * pulse);
  core.addColorStop(0, '#fff6d8');
  core.addColorStop(0.5, '#ffb347');
  core.addColorStop(1, '#ff6a2a');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(sx, sy, sector.star.radius * pulse, 0, Math.PI * 2);
  ctx.fill();
}

function drawWorld(ctx, w, cam, time, game) {
  const sx = w.x - cam.x;
  const sy = w.y - cam.y;
  if (sx < -220 || sx > CONFIG.viewWidth + 220 || sy < -220 || sy > CONFIG.viewHeight + 220) return;
  ctx.save();
  ctx.translate(sx, sy);
  if (w.kind === 'gas') {
    // Banded giant with a tilted ring.
    for (let i = -4; i <= 4; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#d9a441' : '#b9832f';
      ctx.beginPath();
      ctx.ellipse(0, i * 13, w.radius, Math.max(6, w.radius * 0.42 - Math.abs(i) * 9), 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(247, 224, 160, 0.85)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(0, 0, w.radius * 1.55, w.radius * 0.34, -0.28, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(247, 224, 160, 0.35)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, w.radius * 1.78, w.radius * 0.44, -0.28, 0, Math.PI * 2);
    ctx.stroke();
  } else if (w.kind === 'anomaly') {
    const pulse = 1 + 0.08 * Math.sin(time * 3);
    const g = ctx.createRadialGradient(0, 0, 8, 0, 0, w.radius * 1.5 * pulse);
    g.addColorStop(0, 'rgba(240, 182, 255, 0.9)');
    g.addColorStop(0.45, 'rgba(198, 93, 240, 0.45)');
    g.addColorStop(1, 'rgba(198, 93, 240, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, w.radius * 1.5 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f0b6ff';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(0, 0, w.radius * (0.35 + i * 0.25), time * (0.6 + i * 0.2), time * (0.6 + i * 0.2) + Math.PI * 1.2);
      ctx.stroke();
    }
  } else if (w.kind === 'ember') {
    const g = ctx.createRadialGradient(-w.radius * 0.3, -w.radius * 0.3, 6, 0, 0, w.radius);
    g.addColorStop(0, '#ffc46b');
    g.addColorStop(0.55, '#ff7a2f');
    g.addColorStop(1, '#8a2408');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, w.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 220, 120, 0.8)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const a = i * 1.7 + 0.4;
      ctx.beginPath();
      ctx.arc(0, 0, w.radius * (0.4 + i * 0.13), a, a + 1.1);
      ctx.stroke();
    }
  } else if (w.kind === 'ice') {
    const g = ctx.createRadialGradient(-w.radius * 0.3, -w.radius * 0.35, 6, 0, 0, w.radius);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.6, '#bfe8ff');
    g.addColorStop(1, '#5f8fb5');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, w.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(90, 140, 190, 0.7)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-w.radius * 0.6, -w.radius * 0.2);
    ctx.lineTo(w.radius * 0.2, w.radius * 0.35);
    ctx.moveTo(-w.radius * 0.1, -w.radius * 0.6);
    ctx.lineTo(w.radius * 0.5, w.radius * 0.1);
    ctx.stroke();
  } else if (w.kind === 'station' || w.kind === 'derelict') {
    // A ring station: hub, spokes, docking ring, blinking beacon.
    ctx.fillStyle = w.kind === 'derelict' ? '#6b7683' : '#3d5a78';
    ctx.beginPath();
    ctx.arc(0, 0, w.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = w.accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, w.radius * 0.72, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, w.radius * 0.3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + 0.4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * w.radius * 0.3, Math.sin(a) * w.radius * 0.3);
      ctx.lineTo(Math.cos(a) * w.radius * 0.72, Math.sin(a) * w.radius * 0.72);
      ctx.stroke();
    }
    if (w.kind === 'station' || Math.sin(time * 4) > 0) {
      ctx.fillStyle = w.kind === 'derelict' ? '#ffb347' : '#7dffb0';
      ctx.beginPath();
      ctx.arc(0, -w.radius * 0.72, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  // Charted tick + name label.
  ctx.font = '600 13px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = w.charted ? '#7dffb0' : '#dfe9f5';
  ctx.fillText((w.charted ? '✓ ' : '') + w.name, sx, sy - w.radius - 12);
  ctx.font = '11px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = 'rgba(200, 214, 232, 0.75)';
  ctx.fillText(w.blurb, sx, sy + w.radius + 18);
}

function drawAsteroids(ctx, sector, cam) {
  ctx.fillStyle = '#7d7468';
  ctx.strokeStyle = '#4c463e';
  ctx.lineWidth = 1.5;
  for (const a of sector.asteroids) {
    const sx = a.x - cam.x;
    const sy = a.y - cam.y;
    if (sx < -40 || sx > CONFIG.viewWidth + 40 || sy < -40 || sy > CONFIG.viewHeight + 40) continue;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(a.rot);
    ctx.beginPath();
    const n = 7;
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * Math.PI * 2;
      const rr = a.r * a.jag * (0.85 + 0.3 * Math.sin(i * 2.7));
      if (i === 0) ctx.moveTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
      else ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function drawShip(ctx, ship, cam, time) {
  const sx = ship.x - cam.x;
  const sy = ship.y - cam.y;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(ship.angle + Math.PI / 2);
  if (ship.thrusting) {
    const flick = 16 + Math.random() * 12;
    const g = ctx.createLinearGradient(0, 12, 0, 12 + flick + 14);
    g.addColorStop(0, '#ffd76b');
    g.addColorStop(0.5, '#ff8a2f');
    g.addColorStop(1, 'rgba(255, 90, 30, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-7, 12);
    ctx.lineTo(0, 12 + flick + 12);
    ctx.lineTo(7, 12);
    ctx.closePath();
    ctx.fill();
  }
  // Kestrel silhouette: swept dart hull, teal canopy, twin fins.
  ctx.fillStyle = '#e8f2fa';
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.lineTo(9, 10);
  ctx.lineTo(16, 16);
  ctx.lineTo(6, 12);
  ctx.lineTo(-6, 12);
  ctx.lineTo(-16, 16);
  ctx.lineTo(-9, 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#19b8a6';
  ctx.beginPath();
  ctx.ellipse(0, -6, 4.5, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(232, 242, 250, 0.9)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.lineTo(0, 12);
  ctx.stroke();
  ctx.restore();
  // Brief invulnerability shimmer after a hit.
  if (time < ship.invulnerableUntil) {
    ctx.strokeStyle = 'rgba(255, 120, 90, 0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sx, sy, 26, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawScanRing(ctx, scanner, ship, cam, time) {
  if (!scanner.active || !scanner.target) return;
  const tx = scanner.target.x - cam.x;
  const ty = scanner.target.y - cam.y;
  const r = scanner.target.radius + 26 + Math.sin(time * 6) * 3;
  ctx.strokeStyle = 'rgba(125, 255, 176, 0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(tx, ty, r, -Math.PI / 2, -Math.PI / 2 + scanner.progress * Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(125, 255, 176, 0.25)';
  ctx.beginPath();
  ctx.arc(tx, ty, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#7dffb0';
  ctx.fillText(`SCANNING ${scanner.target.name} ${Math.floor(scanner.progress * 100)}%`, tx, ty + r + 22);
}

function drawAutopilot(ctx, game, cam) {
  const target = game.autopilot;
  if (!target) return;
  const tx = target.x - cam.x;
  const ty = target.y - cam.y;
  ctx.strokeStyle = 'rgba(143, 208, 255, 0.5)';
  ctx.setLineDash([6, 8]);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(game.ship.x - cam.x, game.ship.y - cam.y);
  ctx.lineTo(tx, ty);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = '#8fd0ff';
  ctx.beginPath();
  ctx.arc(tx, ty, 10, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(tx - 16, ty);
  ctx.lineTo(tx + 16, ty);
  ctx.moveTo(tx, ty - 16);
  ctx.lineTo(tx, ty + 16);
  ctx.stroke();
}

export function drawScene(ctx, game, time) {
  const cam = game.camera;
  ctx.fillStyle = '#05070f';
  ctx.fillRect(0, 0, CONFIG.viewWidth, CONFIG.viewHeight);
  drawNebulae(ctx, game.sector, cam);
  drawStars(ctx, game.sector, cam, time);
  drawSectorStar(ctx, game.sector, cam, time);
  for (const w of game.sector.worlds) drawWorld(ctx, w, cam, time, game);
  drawAsteroids(ctx, game.sector, cam);
  drawAutopilot(ctx, game, cam);
  drawShip(ctx, game.ship, cam, time);
  drawScanRing(ctx, game.scanner, game.ship, cam, time);
}
