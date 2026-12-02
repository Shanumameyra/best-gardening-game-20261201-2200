// audio.js — all sound is synthesized live with WebAudio. No audio files,
// no network: every blip, splash and chime is built from oscillators.

let ctx = null;
let muted = false;
let musicTimer = null;
let musicStep = 0;

// A gentle pentatonic walk, one note per beat, with a soft bass under it.
const MELODY = [523, 587, 659, 784, 659, 587, 523, 440, 494, 587, 659, 587];
const BASS = [131, 131, 175, 196, 175, 131, 110, 98, 110, 131, 175, 131];

function ensureCtx() {
  if (!ctx) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    } catch (err) {
      ctx = null;
    }
  }
  if (ctx && ctx.state === "suspended") ctx.resume().catch(() => {});
  return ctx;
}

export function unlockAudio() {
  ensureCtx();
}

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  if (muted) stopMusic();
  else startMusic();
  return muted;
}

function tone(freq, dur, type, gain, when = 0, slideTo = null) {
  const ac = ensureCtx();
  if (!ac || muted) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g);
  g.connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, gain, freq) {
  const ac = ensureCtx();
  if (!ac || muted) return;
  const len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = freq;
  const g = ac.createGain();
  g.gain.value = gain;
  src.connect(filter);
  filter.connect(g);
  g.connect(ac.destination);
  src.start();
}

export const sfx = {
  plant() {
    tone(520, 0.12, "sine", 0.18, 0, 780);
  },
  water() {
    noiseBurst(0.35, 0.22, 900);
    tone(300, 0.2, "sine", 0.08, 0, 180);
  },
  till() {
    noiseBurst(0.15, 0.2, 500);
    tone(140, 0.1, "triangle", 0.12);
  },
  harvest() {
    tone(660, 0.12, "sine", 0.16);
    tone(880, 0.14, "sine", 0.16, 0.07);
    tone(1320, 0.2, "sine", 0.14, 0.14);
  },
  coin() {
    tone(988, 0.1, "square", 0.06);
    tone(1319, 0.18, "square", 0.06, 0.08);
  },
  error() {
    tone(160, 0.18, "sawtooth", 0.08, 0, 110);
  },
  day() {
    tone(523, 0.15, "sine", 0.14);
    tone(659, 0.15, "sine", 0.14, 0.12);
    tone(784, 0.3, "sine", 0.14, 0.24);
  },
  weed() {
    noiseBurst(0.12, 0.15, 700);
  },
};

export function startMusic() {
  const ac = ensureCtx();
  if (!ac || muted || musicTimer) return;
  musicTimer = setInterval(() => {
    if (muted) return;
    const note = MELODY[musicStep % MELODY.length];
    const bass = BASS[musicStep % BASS.length];
    tone(note, 0.5, "triangle", 0.05);
    if (musicStep % 2 === 0) tone(bass, 0.9, "sine", 0.06);
    musicStep += 1;
  }, 420);
}

export function stopMusic() {
  if (musicTimer) {
    clearInterval(musicTimer);
    musicTimer = null;
  }
}
