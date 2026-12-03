// audio.js — LETTERSHED sound: tiny Web Audio synth, no audio files.
// The context is created/resumed on the first user gesture, every sound is
// panned slightly toward the side of the screen where its action happened,
// and a single mute flag silences everything.

let ctx = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

function ensureContext() {
  if (muted) return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

// Call from any first tap/click/keypress so later sounds are allowed.
export function unlockAudio() {
  ensureContext();
}

function tone(freq, seconds, type = "sine", pan = 0, delay = 0, gainPeak = 0.12) {
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(gainPeak, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  let node = gain;
  if (ac.createStereoPanner) {
    const panner = ac.createStereoPanner();
    panner.pan.value = Math.max(-1, Math.min(1, pan));
    gain.connect(panner);
    node = panner;
  }
  osc.connect(gain);
  node.connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + seconds + 0.05);
}

export function playKey() {
  tone(520, 0.05, "triangle", 0, 0, 0.05);
}

export function playShed(pan = 0.4) {
  // The shed letter flutters down: a quick falling chirp.
  tone(880, 0.16, "sine", pan, 0, 0.1);
  tone(660, 0.18, "sine", pan, 0.05, 0.09);
  tone(440, 0.22, "sine", pan, 0.1, 0.08);
}

export function playError() {
  tone(160, 0.14, "square", -0.3, 0, 0.05);
}

export function playWin() {
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((f, i) => tone(f, 0.28, "triangle", (i - 1.5) / 3, i * 0.09, 0.11));
}
