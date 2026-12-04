// input.js — keyboard and mouse: WASD/arrows steer, Space scans, E docks,
// M opens the star chart, a click plots an autopilot course to that point.
export function createInput(canvas) {
  const input = {
    thrust: false, brake: false, left: false, right: false,
    scanPressed: false, dockPressed: false, chartPressed: false,
    click: null, // {x, y} in canvas pixels, consumed by the game loop
  };
  const keys = new Set();
  const down = (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    keys.add(e.code);
    if (e.code === 'Space' && !e.repeat) input.scanPressed = true;
    if (e.code === 'KeyE' && !e.repeat) input.dockPressed = true;
    if (e.code === 'KeyM' && !e.repeat) input.chartPressed = true;
    sync();
  };
  const up = (e) => { keys.delete(e.code); sync(); };
  const sync = () => {
    input.thrust = keys.has('KeyW') || keys.has('ArrowUp');
    input.brake = keys.has('KeyS') || keys.has('ArrowDown');
    input.left = keys.has('KeyA') || keys.has('ArrowLeft');
    input.right = keys.has('KeyD') || keys.has('ArrowRight');
  };
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  canvas.addEventListener('mousedown', (e) => {
    const rect = canvas.getBoundingClientRect();
    input.click = {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  });
  return input;
}

// Autopilot: steer the ship toward a plotted point, throttling near it.
export function autopilotSteer(ship, target, dt) {
  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 26) return { done: true, thrust: false, left: false, right: false, brake: true };
  const want = Math.atan2(dy, dx);
  let diff = want - ship.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const facing = Math.abs(diff) < 0.5;
  const speed = Math.hypot(ship.vx, ship.vy);
  return {
    done: false,
    thrust: facing && speed < 300,
    left: diff < -0.08,
    right: diff > 0.08,
    brake: !facing && speed > 120,
  };
}
