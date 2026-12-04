// hud.js — the Kestrel's instrument panel, drawn on the canvas so the
// screenshots show it: fuel gauge, helium-3 and credits, mission clock,
// objective tracker, discovery log, minimap and banners.
import { CONFIG, STAGES } from './config.js';
import { clockString } from './log.js';

function bar(ctx, x, y, w, h, frac, fill, label, valueText) {
  ctx.fillStyle = 'rgba(8, 14, 26, 0.72)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(180, 200, 230, 0.4)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x + 2, y + 2, Math.max(0, (w - 4) * Math.min(1, Math.max(0, frac))), h - 4);
  ctx.font = '600 11px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.strokeStyle = 'rgba(5, 9, 18, 0.9)';
  ctx.lineWidth = 3;
  ctx.strokeText(label, x + 6, y + h / 2 + 4);
  ctx.fillStyle = '#eaf2fb';
  ctx.fillText(label, x + 6, y + h / 2 + 4);
  ctx.textAlign = 'right';
  ctx.strokeText(valueText, x + w - 6, y + h / 2 + 4);
  ctx.fillText(valueText, x + w - 6, y + h / 2 + 4);
}

export function drawTopBar(ctx, game) {
  const ship = game.ship;
  const stage = STAGES[game.stageIndex];
  ctx.fillStyle = 'rgba(5, 9, 18, 0.78)';
  ctx.fillRect(0, 0, CONFIG.viewWidth, 64);
  ctx.fillStyle = '#19b8a6';
  ctx.fillRect(0, 64, CONFIG.viewWidth, 2);
  ctx.font = '700 17px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f2f7ff';
  ctx.fillText('KESTREL  ·  STARLIGHT CARTOGRAPHER', 16, 26);
  ctx.font = '11px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#9fc3e8';
  ctx.fillText(stage.title, 16, 46);
  bar(ctx, 420, 14, 230, 20, ship.fuel / ship.fuelMax,
    ship.fuel < 25 ? '#ff5a3c' : '#ffb347', 'FUEL', `${Math.floor(ship.fuel)} / ${ship.fuelMax}`);
  bar(ctx, 420, 40, 230, 20, ship.hull / CONFIG.hullMax,
    ship.hull < 30 ? '#ff5a3c' : '#7dffb0', 'HULL', `${Math.floor(ship.hull)}%`);
  ctx.font = '700 15px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#ffd76b';
  ctx.textAlign = 'left';
  ctx.fillText(`⛽ He-3  ${Math.floor(ship.helium3)}`, 672, 28);
  ctx.fillStyle = '#f2f7ff';
  ctx.fillText(`◈ ${ship.credits} CR`, 672, 50);
  const clock = clockString(game.clockLeft);
  ctx.font = '700 22px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillStyle = game.clockLeft < 90 ? '#ff5a3c' : '#eaf2fb';
  ctx.fillText(`⏱ ${clock}`, CONFIG.viewWidth - 16, 30);
  ctx.font = '11px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#9fc3e8';
  ctx.fillText('MISSION CLOCK', CONFIG.viewWidth - 16, 48);
}

export function drawObjective(ctx, game) {
  const stage = STAGES[game.stageIndex];
  ctx.fillStyle = 'rgba(8, 14, 26, 0.72)';
  ctx.fillRect(16, 76, 330, 64);
  ctx.strokeStyle = 'rgba(25, 184, 166, 0.6)';
  ctx.lineWidth = 1;
  ctx.strokeRect(16.5, 76.5, 330, 64);
  ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#19b8a6';
  ctx.fillText('OBJECTIVE', 28, 96);
  ctx.fillStyle = '#eaf2fb';
  ctx.font = '12px "Segoe UI", system-ui, sans-serif';
  wrapText(ctx, stage.objective, 28, 114, 306, 15);
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let yy = y;
  let lines = 0;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, yy);
      line = word;
      yy += lineHeight;
      lines++;
    } else line = test;
  }
  ctx.fillText(line, x, yy);
  return lines + 1;
}

export function drawLogPanel(ctx, game) {
  const x = CONFIG.viewWidth - 316;
  const y = 76;
  const w = 300;
  const h = 240;
  ctx.fillStyle = 'rgba(8, 14, 26, 0.78)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(180, 200, 230, 0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  ctx.font = '700 12px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd76b';
  ctx.fillText('DISCOVERY LOG', x + 12, y + 20);
  ctx.fillStyle = '#9fc3e8';
  ctx.font = '11px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`${game.log.entries.length} entries  ·  ${game.discoveries.length} worlds charted`, x + 12, y + 36);
  ctx.font = '12px "Segoe UI", system-ui, sans-serif';
  let yy = y + 58;
  const entries = game.log.entries.slice(-4);
  if (entries.length === 0) {
    ctx.fillStyle = '#8fa8c4';
    ctx.fillText('Nothing charted yet. Fly to a world', x + 12, yy);
    ctx.fillText('and press SPACE to scan it.', x + 12, yy + 16);
  }
  for (const e of entries) {
    ctx.fillStyle = e.kind === 'note' ? '#9fc3e8' : '#7dffb0';
    ctx.fillText(`[${e.time}] ${e.name}`, x + 12, yy);
    ctx.fillStyle = '#dfe9f5';
    ctx.font = '11px "Segoe UI", system-ui, sans-serif';
    const lines = wrapText(ctx, e.text, x + 12, yy + 14, w - 24, 13);
    yy += 16 + lines * 13 + 8;
    ctx.font = '12px "Segoe UI", system-ui, sans-serif';
  }
}

export function drawMinimap(ctx, game) {
  const size = 168;
  const x = 16;
  const y = CONFIG.viewHeight - size - 16;
  const sx = size / CONFIG.worldWidth;
  const sy = size / CONFIG.worldHeight;
  ctx.fillStyle = 'rgba(8, 14, 26, 0.78)';
  ctx.fillRect(x, y, size, size);
  ctx.strokeStyle = 'rgba(180, 200, 230, 0.4)';
  ctx.strokeRect(x + 0.5, y + 0.5, size, size);
  ctx.font = '700 10px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#9fc3e8';
  ctx.fillText('STAR CHART  (M)', x + 8, y + 14);
  // Flare zone and belt, faint.
  ctx.fillStyle = 'rgba(255, 110, 60, 0.25)';
  ctx.beginPath();
  ctx.arc(x + game.sector.star.x * sx, y + game.sector.star.y * sy, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(125, 116, 104, 0.35)';
  ctx.fillRect(x + game.sector.belt.x * sx, y + game.sector.belt.y * sy,
    game.sector.belt.w * sx, game.sector.belt.h * sy);
  for (const w of game.sector.worlds) {
    ctx.fillStyle = w.charted ? '#7dffb0' : w.color;
    ctx.beginPath();
    ctx.arc(x + w.x * sx, y + w.y * sy, w.kind === 'gas' ? 6 : 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Ship marker + view box.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x + game.ship.x * sx, y + game.ship.y * sy, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
  ctx.strokeRect(
    x + game.camera.x * sx, y + game.camera.y * sy,
    CONFIG.viewWidth * sx, CONFIG.viewHeight * sy);
}

export function drawHints(ctx, game) {
  ctx.font = '12px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(223, 233, 245, 0.85)';
  const near = game.nearestWorld;
  let hint = 'WASD / arrows — thrust & turn · S — brake · SPACE — scan · E — dock · M — chart · click — plot course';
  if (near && !near.charted) hint = `SPACE — scan ${near.name}  ·  ${hint}`;
  if (game.dockable) hint = `E — dock at ${game.dockable.name}  ·  ${hint}`;
  ctx.fillText(hint, 16, CONFIG.viewHeight - 16);
}

export function drawBanner(ctx, game) {
  if (!game.banner) return;
  const { title, sub, until } = game.banner;
  const alpha = Math.min(1, (until - game.now) / 0.6);
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  const w = 620;
  const x = (CONFIG.viewWidth - w) / 2;
  const y = 150;
  ctx.fillStyle = 'rgba(5, 12, 24, 0.88)';
  ctx.fillRect(x, y, w, 86);
  ctx.strokeStyle = '#ffd76b';
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, w - 2, 86);
  ctx.font = '700 24px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd76b';
  ctx.fillText(title, CONFIG.viewWidth / 2, y + 36);
  ctx.font = '14px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#eaf2fb';
  ctx.fillText(sub, CONFIG.viewWidth / 2, y + 62);
  ctx.restore();
}

export function drawStarChartOverlay(ctx, game) {
  ctx.fillStyle = 'rgba(3, 6, 12, 0.92)';
  ctx.fillRect(0, 0, CONFIG.viewWidth, CONFIG.viewHeight);
  ctx.font = '700 26px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f2f7ff';
  ctx.fillText('THE VERMILION REACH — STAR CHART', CONFIG.viewWidth / 2, 60);
  ctx.font = '14px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#9fc3e8';
  ctx.fillText('M — close chart  ·  click a world to plot a course', CONFIG.viewWidth / 2, 86);
  const mapW = 900;
  const mapH = 620;
  const ox = (CONFIG.viewWidth - mapW) / 2;
  const oy = 110;
  const sx = mapW / CONFIG.worldWidth;
  const sy = mapH / CONFIG.worldHeight;
  ctx.strokeStyle = 'rgba(180, 200, 230, 0.4)';
  ctx.strokeRect(ox, oy, mapW, mapH);
  ctx.fillStyle = 'rgba(255, 110, 60, 0.2)';
  ctx.beginPath();
  ctx.arc(ox + game.sector.star.x * sx, oy + game.sector.star.y * sy, CONFIG.flareRadius * sx, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(125, 116, 104, 0.25)';
  ctx.fillRect(ox + game.sector.belt.x * sx, oy + game.sector.belt.y * sy,
    game.sector.belt.w * sx, game.sector.belt.h * sy);
  ctx.font = '700 13px "Segoe UI", system-ui, sans-serif';
  for (const w of game.sector.worlds) {
    const wx = ox + w.x * sx;
    const wy = oy + w.y * sy;
    ctx.fillStyle = w.color;
    ctx.beginPath();
    ctx.arc(wx, wy, w.charted ? 12 : 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = w.charted ? '#7dffb0' : '#eaf2fb';
    ctx.textAlign = 'left';
    ctx.fillText(`${w.charted ? '✓ ' : ''}${w.name}`, wx + 16, wy + 5);
    ctx.font = '11px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#9fc3e8';
    ctx.fillText(w.blurb, wx + 16, wy + 20);
    ctx.font = '700 13px "Segoe UI", system-ui, sans-serif';
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ox + game.ship.x * sx, oy + game.ship.y * sy, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = '700 12px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('KESTREL', ox + game.ship.x * sx + 10, oy + game.ship.y * sy + 4);
}
