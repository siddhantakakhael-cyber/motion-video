import { mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { RATE, normalize, writeWav } from "./lib/wav.mjs";

/**
 * Comic SFX + D-minor score for the superhero fail reel.
 *
 *   node scripts/sfx.mjs videos/superhero-fail
 *
 * Silent narration, so everything here is synthesised: a drone bed, a 52 Hz
 * thump on every cut, a whoosh into the punch, a noise burst + sub drop for
 * the impact, plate thunks for the rank board, a comic wobble for the floating
 * head, a ticking clock under the winner card, a bright bell stack for the
 * judge, a dark buzzer for the verdict and the ident bell for the CTA.
 * Deterministic: the noise comes from a seeded LCG, never Math.random().
 */
const dir = process.argv[2];
if (!dir) {
  console.error("usage: node scripts/sfx.mjs videos/<slug>");
  process.exit(1);
}

const cues = JSON.parse(readFileSync(path.join(dir, "cues.json"), "utf8"));
const total = Math.round(cues.duration * RATE);

/* seeded noise, stable across runs */
let seed = 20251201;
const rnd = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};
const noise = () => rnd() * 2 - 1;

const music = new Float32Array(total); // the bed, ducks under the hits
const sfx = new Float32Array(total); // one-shots, always on top
const tick = new Float32Array(total); // clock + rises, music-ish

const at = (t) => Math.round(t * RATE);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/* ---------- bed: D minor drone ---------- */
const partials = [
  { f: 73.42, a: 0.5, lfo: 0.031 },
  { f: 110.0, a: 0.26, lfo: 0.043 },
  { f: 146.83, a: 0.2, lfo: 0.027 },
  { f: 174.61, a: 0.12, lfo: 0.053 },
  { f: 220.0, a: 0.06, lfo: 0.037 },
  { f: 293.66, a: 0.035, lfo: 0.019 },
];
for (let i = 0; i < total; i++) {
  const t = i / RATE;
  let v = 0;
  for (const p of partials) {
    const swell = 0.55 + 0.45 * Math.sin(2 * Math.PI * p.lfo * t - Math.PI / 2);
    v += p.a * swell * Math.sin(2 * Math.PI * p.f * t);
  }
  const air = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(2 * Math.PI * 0.017 * t));
  music[i] = v * (0.55 + 0.45 * air) * cues.bed;
}
normalize(music, 0.34);

/* ---------- primitives ---------- */
function thump(t0, amp = 1, { len = 1.1, f0 = 52, f1 = 38 } = {}) {
  const start = at(t0);
  const n = at(len);
  for (let i = 0; i < n && start + i < total; i++) {
    const t = i / RATE;
    const env = Math.exp(-t * 5.5);
    const body = Math.sin(2 * Math.PI * f0 * t) * 0.95 + Math.sin(2 * Math.PI * f1 * t) * 0.55;
    const click = (Math.sin(2 * Math.PI * 780 * t) * 0.3 + noise() * 0.5) * Math.exp(-t * 40) * 0.5;
    sfx[start + i] += (body + click) * env * amp;
  }
}

function whoosh(t0, dur = 0.55, amp = 0.5, { from = 400, to = 3600 } = {}) {
  const start = at(t0);
  const n = at(dur);
  let lp = 0;
  for (let i = 0; i < n && start + i < total; i++) {
    const k = i / n;
    const env = Math.sin(Math.PI * k) ** 1.6;
    /* one-pole low-pass sweeping up gives the airy "shhk" */
    const cut = from + (to - from) * k;
    const a = clamp(cut / (RATE / 2), 0.002, 0.9);
    lp += a * (noise() - lp);
    sfx[start + i] += lp * env * amp * 2.2;
  }
}

function boom(t0, amp = 1) {
  /* punch impact: noise burst + 90 Hz body + sub drop 120 → 32 */
  const start = at(t0);
  const n = at(1.4);
  let lp = 0;
  let phase = 0;
  for (let i = 0; i < n && start + i < total; i++) {
    const t = i / RATE;
    const k = clamp(t / 0.5);
    const f = 120 * Math.pow(32 / 120, k);
    phase += (2 * Math.PI * f) / RATE;
    const sub = Math.sin(phase) * Math.exp(-t * 3.4);
    const a = clamp(900 / (RATE / 2), 0.002, 0.9);
    lp += a * (noise() - lp);
    const burst = lp * Math.exp(-t * 14) * 2.4;
    const crackle = (noise() > 0.7 ? noise() * 0.4 : 0) * Math.exp(-t * 26);
    sfx[start + i] += (sub * 0.95 + burst + crackle) * amp;
  }
  /* debris patter after the hit */
  const p0 = at(t0 + 0.18);
  for (let i = 0; i < at(1.5) && p0 + i < total; i++) {
    const t = i / RATE;
    const grain = noise() * Math.exp(-t * 2.6) * 0.10;
    sfx[p0 + i] += grain * (0.5 + 0.5 * Math.sin(2 * Math.PI * 9 * t)) * amp;
  }
}

function thunk(t0, { amp = 0.4, f = 160, len = 0.3 } = {}) {
  const start = at(t0);
  const n = at(len);
  for (let i = 0; i < n && start + i < total; i++) {
    const t = i / RATE;
    const env = Math.exp(-t * 16);
    const body = Math.sin(2 * Math.PI * f * t) * 0.7 + Math.sin(2 * Math.PI * f * 2.02 * t) * 0.3;
    sfx[start + i] += (body + noise() * Math.exp(-t * 60) * 0.6) * env * amp;
  }
}

function boing(t0, { amp = 0.42, len = 0.85 } = {}) {
  /* comic rubber-band: pitch wobbles down over a sine */
  const start = at(t0);
  const n = at(len);
  let phase = 0;
  for (let i = 0; i < n && start + i < total; i++) {
    const t = i / RATE;
    const f = 300 + 240 * Math.exp(-t * 5) + 120 * Math.sin(2 * Math.PI * 9 * t) * Math.exp(-t * 2.2);
    phase += (2 * Math.PI * f) / RATE;
    const env = Math.exp(-t * 3.2);
    const v = Math.sin(phase) * 0.8 + Math.sin(phase * 2) * 0.16 + Math.sin(phase * 3.01) * 0.06;
    sfx[start + i] += v * env * amp;
  }
}

function ding(t0, { amp = 0.4, base = 880, len = 2.6 } = {}) {
  /* FM bell stack */
  const start = at(t0);
  const n = at(len);
  const ratios = [1, 2.01, 2.98, 4.21, 5.43];
  const gains = [0.6, 0.28, 0.18, 0.1, 0.06];
  for (let i = 0; i < n && start + i < total; i++) {
    const t = i / RATE;
    let v = 0;
    for (let h = 0; h < ratios.length; h++) {
      const modEnv = Math.exp(-t * 6) * base * ratios[h] * 0.7;
      const car = Math.sin(2 * Math.PI * base * ratios[h] * t + Math.sin(2 * Math.PI * base * ratios[h] * t) * modEnv / (base * ratios[h]) * 2);
      v += car * gains[h] * Math.exp(-t * (1.1 + h * 0.6));
    }
    sfx[start + i] += v * amp;
  }
}

function choir(t0, dur, { amp = 0.22, root = 146.83 } = {}) {
  /* a wide, slow choral-ish stack: root, fifth, octave with vibrato */
  const start = at(t0);
  const n = at(dur);
  const voices = [1, 1.5, 2, 2.5, 3];
  for (let i = 0; i < n && start + i < total; i++) {
    const t = i / RATE;
    const env = Math.min(1, t / 0.5) * Math.min(1, (dur - t) / 0.7);
    let v = 0;
    for (let h = 0; h < voices.length; h++) {
      const vib = 1 + 0.0035 * Math.sin(2 * Math.PI * (4.6 + h * 0.4) * t);
      v += Math.sin(2 * Math.PI * root * voices[h] * vib * t) * (0.5 / (h + 1.4));
    }
    tick[start + i] += v * env * amp;
  }
}

function tickTock(t0, dur, { amp = 0.16 } = {}) {
  const start = at(t0);
  for (let k = 0; k * 0.5 < dur; k++) {
    const t = t0 + k * 0.5;
    const s = at(t);
    const hi = k % 2 === 0;
    for (let i = 0; i < at(0.06) && s + i < total; i++) {
      const tt = i / RATE;
      const env = Math.exp(-tt * 90);
      sfx[s + i] += (Math.sin(2 * Math.PI * (hi ? 2100 : 1500) * tt) * 0.5 + noise() * 0.35) * env * amp;
    }
  }
}

function rise(t0, dur, { amp = 0.16, from = 220, to = 880 } = {}) {
  const start = at(t0);
  const n = at(dur);
  let phase = 0;
  for (let i = 0; i < n && start + i < total; i++) {
    const k = i / n;
    const f = from * Math.pow(to / from, k);
    phase += (2 * Math.PI * f) / RATE;
    const env = Math.sin(Math.PI * k) ** 1.4;
    tick[start + i] += (Math.sin(phase) * 0.7 + Math.sin(phase * 2.002) * 0.2) * env * amp;
  }
}

function buzzer(t0, dur = 0.9, { amp = 0.32 } = {}) {
  const start = at(t0);
  const n = at(dur);
  for (let i = 0; i < n && start + i < total; i++) {
    const t = i / RATE;
    const env = Math.min(1, t / 0.02) * Math.min(1, (dur - t) / 0.12);
    const f = 92 * (1 + 0.02 * Math.sin(2 * Math.PI * 7 * t));
    let v = 0;
    for (let h = 1; h <= 7; h++) v += Math.sin(2 * Math.PI * f * h * t) / h;
    sfx[start + i] += v * env * amp * 0.5;
  }
}

/* ---------- the cue sheet ---------- */
const C = cues.cues;
for (const c of C) {
  switch (c.type) {
    case "thump":
      thump(c.at, c.amp ?? 0.9);
      break;
    case "whoosh":
      whoosh(c.at, c.dur ?? 0.55, c.amp ?? 0.5, c);
      break;
    case "boom":
      whoosh(c.at - 0.34, 0.34, 0.42, { from: 500, to: 4200 });
      boom(c.at, c.amp ?? 1);
      break;
    case "thunk":
      thunk(c.at, c);
      break;
    case "boing":
      boing(c.at, c);
      break;
    case "ding":
      ding(c.at, c);
      break;
    case "choir":
      choir(c.at, c.dur ?? 2, c);
      break;
    case "tick":
      tickTock(c.at, c.dur ?? 4, c);
      break;
    case "rise":
      rise(c.at, c.dur ?? 1, c);
      break;
    case "buzzer":
      buzzer(c.at, c.dur ?? 0.9, c);
      break;
    default:
      console.warn(`  ! unknown cue type ${c.type}`);
  }
}

/* ---------- duck the bed under the loud one-shots ---------- */
const duck = new Float32Array(total).fill(1);
for (const c of C) {
  if (!["boom", "buzzer", "thump"].includes(c.type)) continue;
  const s = Math.max(0, at(c.at) - at(0.05));
  const len = at(0.9);
  for (let i = 0; i < len && s + i < total; i++) {
    const e = Math.exp(-(i / RATE) * 4);
    duck[s + i] = Math.min(duck[s + i], 0.35 + 0.65 * (1 - e));
  }
}

const out = new Float32Array(total);
for (let i = 0; i < total; i++) {
  out[i] = music[i] * duck[i] + sfx[i] + tick[i];
}

/* soft-clip the peaks instead of letting one hit pump the whole mix */
let peak = 0;
for (let i = 0; i < total; i++) peak = Math.max(peak, Math.abs(out[i]));
const drive = 0.92 / Math.max(0.0001, peak);
for (let i = 0; i < total; i++) {
  const x = out[i] * drive;
  out[i] = Math.tanh(x * 1.25) * 0.82;
}
normalize(out, 0.94);

const inLen = at(0.015);
const outLen = at(Math.min(0.7, cues.duration * 0.12));
for (let i = 0; i < inLen; i++) out[i] *= i / inLen;
for (let i = 0; i < outLen; i++) out[total - 1 - i] *= i / outLen;

mkdirSync(path.join(dir, "audio"), { recursive: true });
const file = path.join(dir, "audio/sfx.wav");
const length = writeWav(file, out, RATE);
console.log(`sfx: ${file} · ${length.toFixed(2)}s · ${C.length} cues · peak ${peak.toFixed(2)}`);
