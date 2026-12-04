// audio.js — all sound is synthesized with WebAudio: a thrust hum, a scan
// ping, a discovery chime and a low ambient pad. No audio files, no network.
export function createAudio() {
  return {
    ctx: null, master: null, thrustOsc: null, thrustGain: null,
    padOscA: null, padOscB: null, padGain: null, enabled: true,
  };
}

export function ensureAudio(audio) {
  if (audio.ctx) {
    if (audio.ctx.state === 'suspended') audio.ctx.resume();
    return;
  }
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  const ctx = new Ctx();
  audio.ctx = ctx;
  audio.master = ctx.createGain();
  audio.master.gain.value = 0.5;
  audio.master.connect(ctx.destination);
  // Thrust hum: a sawtooth through a low-pass, gain follows the throttle.
  audio.thrustOsc = ctx.createOscillator();
  audio.thrustOsc.type = 'sawtooth';
  audio.thrustOsc.frequency.value = 62;
  const thrustFilter = ctx.createBiquadFilter();
  thrustFilter.type = 'lowpass';
  thrustFilter.frequency.value = 320;
  audio.thrustGain = ctx.createGain();
  audio.thrustGain.gain.value = 0;
  audio.thrustOsc.connect(thrustFilter);
  thrustFilter.connect(audio.thrustGain);
  audio.thrustGain.connect(audio.master);
  audio.thrustOsc.start();
  // Ambient pad: two detuned sines, barely there.
  audio.padOscA = ctx.createOscillator();
  audio.padOscA.type = 'sine';
  audio.padOscA.frequency.value = 55;
  audio.padOscB = ctx.createOscillator();
  audio.padOscB.type = 'sine';
  audio.padOscB.frequency.value = 55.7;
  audio.padGain = ctx.createGain();
  audio.padGain.gain.value = 0.045;
  audio.padOscA.connect(audio.padGain);
  audio.padOscB.connect(audio.padGain);
  audio.padGain.connect(audio.master);
  audio.padOscA.start();
  audio.padOscB.start();
}

export function setThrustSound(audio, level) {
  if (!audio.ctx || !audio.thrustGain) return;
  const target = audio.enabled ? level * 0.16 : 0;
  audio.thrustGain.gain.setTargetAtTime(target, audio.ctx.currentTime, 0.08);
  if (audio.thrustOsc) {
    audio.thrustOsc.frequency.setTargetAtTime(58 + level * 34, audio.ctx.currentTime, 0.1);
  }
}

function blip(audio, freq, dur, type, gainValue, when = 0) {
  if (!audio.ctx || !audio.enabled) return;
  const t = audio.ctx.currentTime + when;
  const osc = audio.ctx.createOscillator();
  osc.type = type;
  osc.frequency.value = freq;
  const g = audio.ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gainValue, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g);
  g.connect(audio.master);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

export function playScanPing(audio) {
  blip(audio, 880, 0.5, 'sine', 0.22);
  blip(audio, 1320, 0.4, 'sine', 0.1, 0.08);
}

export function playDiscoveryChime(audio) {
  blip(audio, 523.25, 0.5, 'triangle', 0.25);
  blip(audio, 659.25, 0.5, 'triangle', 0.25, 0.12);
  blip(audio, 783.99, 0.8, 'triangle', 0.28, 0.24);
  blip(audio, 1046.5, 1.0, 'sine', 0.18, 0.36);
}

export function playDockClunk(audio) {
  blip(audio, 180, 0.25, 'square', 0.18);
  blip(audio, 120, 0.35, 'square', 0.14, 0.1);
}

export function playAlarm(audio) {
  blip(audio, 220, 0.3, 'square', 0.16);
  blip(audio, 185, 0.3, 'square', 0.16, 0.18);
}
