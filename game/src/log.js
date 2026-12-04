// log.js — the discovery log: every find the survey records, with the
// mission-clock time it was made at. The HUD panel reads straight from here.
export function createLog() {
  return { entries: [] };
}

export function clockString(secondsLeft) {
  const s = Math.max(0, Math.ceil(secondsLeft));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

export function addDiscovery(log, world, clockLeft, reward) {
  const entry = {
    name: world.name,
    kind: world.kind,
    text: world.scanText,
    time: clockString(clockLeft),
    reward,
  };
  log.entries.push(entry);
  return entry;
}

export function addNote(log, text, clockLeft) {
  log.entries.push({ name: 'NOTE', kind: 'note', text, time: clockString(clockLeft), reward: 0 });
}
