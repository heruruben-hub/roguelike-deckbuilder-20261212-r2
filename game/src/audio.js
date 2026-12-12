// Tiny WebAudio sound kit: every sound is synthesized, nothing is loaded.
// A soft foghorn for the keeper, paper snaps for cards, thuds for hits.
let ctx = null;
let muted = false;

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, dur, type = "sine", gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

export const sfx = {
  cardPlay() { tone(660, 0.09, "triangle", 0.10, 990); },
  hit() { tone(160, 0.16, "square", 0.10, 70); tone(90, 0.2, "sine", 0.16, 45); },
  block() { tone(320, 0.12, "triangle", 0.10, 240); },
  hurt() { tone(220, 0.22, "sawtooth", 0.08, 110); },
  heal() { tone(523, 0.18, "sine", 0.10); tone(784, 0.24, "sine", 0.10, null, 0.1); },
  coin() { tone(988, 0.09, "square", 0.06); tone(1319, 0.16, "square", 0.06, null, 0.07); },
  foghorn() { tone(98, 0.7, "sawtooth", 0.07, 92); tone(147, 0.7, "triangle", 0.09, 138); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.3, "triangle", 0.12, null, i * 0.13)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, "triangle", 0.12, null, i * 0.18)); },
  turn() { tone(440, 0.08, "triangle", 0.07, 554); },
};

export function toggleMute() {
  muted = !muted;
  return muted;
}
export function isMuted() {
  return muted;
}
