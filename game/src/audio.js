// Sunnybrook Hollow — tiny WebAudio synth. No audio files, no network:
// every sound is a few oscillators shaped in code.

let audioCtx = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

function ctx() {
  if (audioCtx) return audioCtx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  audioCtx = new AC();
  return audioCtx;
}

/** Play one soft tone: frequency, seconds, wave shape, volume. */
function tone(freq, seconds, type, volume, when = 0) {
  if (muted) return;
  const ac = ctx();
  if (!ac) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + seconds + 0.05);
}

export function playPlant() {
  tone(392, 0.12, 'sine', 0.12);
  tone(523, 0.16, 'sine', 0.1, 0.07);
}

export function playWater() {
  tone(880, 0.1, 'sine', 0.06);
  tone(659, 0.12, 'sine', 0.05, 0.06);
  tone(523, 0.14, 'sine', 0.05, 0.12);
}

export function playHarvest() {
  tone(523, 0.1, 'triangle', 0.12);
  tone(659, 0.1, 'triangle', 0.12, 0.08);
  tone(784, 0.18, 'triangle', 0.12, 0.16);
}

export function playCoin() {
  tone(988, 0.09, 'square', 0.05);
  tone(1319, 0.16, 'square', 0.05, 0.07);
}

export function playWeed() {
  tone(220, 0.08, 'triangle', 0.08);
  tone(180, 0.1, 'triangle', 0.08, 0.06);
}

export function playError() {
  tone(196, 0.18, 'sawtooth', 0.05);
}

export function playClick() {
  tone(660, 0.06, 'sine', 0.08);
}

export function playDayEnd() {
  tone(392, 0.14, 'triangle', 0.1);
  tone(330, 0.14, 'triangle', 0.1, 0.12);
  tone(262, 0.22, 'triangle', 0.1, 0.24);
}

export function playSeason() {
  tone(523, 0.12, 'triangle', 0.1);
  tone(659, 0.12, 'triangle', 0.1, 0.1);
  tone(784, 0.12, 'triangle', 0.1, 0.2);
  tone(1047, 0.24, 'triangle', 0.1, 0.3);
}
