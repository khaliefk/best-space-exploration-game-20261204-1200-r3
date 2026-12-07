// Small procedural sounds synthesized with WebAudio. No audio files,
// nothing to download: scan sweeps, discovery chimes, hull hits, dock
// confirmations and the storm alarm.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type, gain, slideTo, delay) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const start = ac.currentTime + (delay || 0);
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, start);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + dur);
  g.gain.setValueAtTime(gain || 0.08, start);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(start);
  osc.stop(start + dur);
}

export function playScan() { tone(920, 0.38, 'sine', 0.07, 230); }
export function playPing() { tone(1320, 0.18, 'sine', 0.06); tone(1760, 0.12, 'sine', 0.035, null, 0.05); }
export function playChart() {
  tone(523, 0.16, 'triangle', 0.09);
  tone(784, 0.2, 'triangle', 0.09, null, 0.09);
  tone(1046, 0.32, 'triangle', 0.09, null, 0.19);
}
export function playHit() { tone(110, 0.25, 'sawtooth', 0.1, 55); tone(70, 0.2, 'square', 0.05, 40); }
export function playDock() { tone(392, 0.3, 'triangle', 0.09); tone(587, 0.42, 'triangle', 0.09, null, 0.12); }
export function playAlarm() { tone(660, 0.16, 'square', 0.045); tone(660, 0.16, 'square', 0.045, null, 0.2); }
export function playUi() { tone(740, 0.09, 'triangle', 0.05); }
