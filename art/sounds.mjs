// Synthesizes the TV sound effects (WAV) and music loops (MP3 via ffmpeg) into roku/sounds.
// Run: node art/sounds.mjs

import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(here, "..", "roku", "sounds");
const tmpDir = path.join(here, ".tmp");
fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(tmpDir, { recursive: true });

const RATE = 22050;
let seed = 12345;
const rand = () => {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed / 2147483648;
};
const noise = () => rand() * 2 - 1;

function buffer(secs) {
  return new Float32Array(Math.ceil(secs * RATE));
}

function writeWav(file, data, target = 0.9) {
  let peak = 0;
  for (const v of data) peak = Math.max(peak, Math.abs(v));
  const gain = peak > 0 ? target / peak : 1;
  const buf = Buffer.alloc(44 + data.length * 2);
  buf.write("RIFF", 0);
  buf.writeUInt32LE(36 + data.length * 2, 4);
  buf.write("WAVE", 8);
  buf.write("fmt ", 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(RATE, 24);
  buf.writeUInt32LE(RATE * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(data.length * 2, 40);
  for (let i = 0; i < data.length; i++) {
    buf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(data[i] * gain * 32767))), 44 + i * 2);
  }
  fs.writeFileSync(file, buf);
}

// one-pole low pass
function lowpass(data, cutoff) {
  const rc = 1 / (2 * Math.PI * cutoff);
  const a = 1 / RATE / (rc + 1 / RATE);
  let y = 0;
  for (let i = 0; i < data.length; i++) {
    y += a * (data[i] - y);
    data[i] = y;
  }
  return data;
}

function tone(data, start, dur, freqFn, wave, vol, env = "pluck") {
  let phase = 0;
  const s0 = Math.floor(start * RATE);
  const n = Math.floor(dur * RATE);
  for (let i = 0; i < n && s0 + i < data.length; i++) {
    const t = i / RATE;
    phase += freqFn(t) / RATE;
    const p = phase % 1;
    let v;
    if (wave === "sine") v = Math.sin(2 * Math.PI * p);
    else if (wave === "square") v = p < 0.5 ? 0.6 : -0.6;
    else if (wave === "tri") v = 4 * Math.abs(p - 0.5) - 1;
    else v = 2 * p - 1;
    let e;
    if (env === "pluck") e = Math.exp(-t * 6 / dur) * Math.min(1, t * 400);
    else if (env === "flat") e = Math.min(1, t * 200, (dur - t) * 60);
    else e = Math.min(1, t * 50) * Math.max(0, 1 - t / dur);
    data[s0 + i] += v * e * vol;
  }
}

function noiseBurst(data, start, dur, vol, cutoff, shape = (t) => Math.exp(-t * 20)) {
  const s0 = Math.floor(start * RATE);
  const n = Math.floor(dur * RATE);
  const tmp = new Float32Array(n);
  for (let i = 0; i < n; i++) tmp[i] = noise() * shape(i / RATE);
  if (cutoff) lowpass(tmp, cutoff);
  for (let i = 0; i < n && s0 + i < data.length; i++) data[s0 + i] += tmp[i] * vol;
}

const SFX = {
  kick() {
    const d = buffer(0.3);
    tone(d, 0, 0.25, (t) => 140 - 300 * t, "sine", 1, "pluck");
    noiseBurst(d, 0, 0.03, 0.5, 4000);
    return d;
  },
  cheer() {
    const d = buffer(2.0);
    noiseBurst(d, 0, 2.0, 1, 1800, (t) => Math.min(1, t * 6) * Math.max(0, 1 - t / 2.0) * (0.8 + 0.2 * Math.sin(t * 13)));
    for (let k = 0; k < 10; k++) {
      const st = rand() * 0.8;
      const f0 = 500 + rand() * 500;
      tone(d, st, 0.6, (t) => f0 + 300 * Math.sin(t * 5), "tri", 0.08, "fade");
    }
    return d;
  },
  crack() {
    const d = buffer(0.5);
    noiseBurst(d, 0, 0.06, 1.2, 6000, (t) => Math.exp(-t * 60));
    for (let k = 0; k < 8; k++) noiseBurst(d, 0.04 + rand() * 0.25, 0.03, 0.4, 3000, (t) => Math.exp(-t * 90));
    tone(d, 0, 0.2, () => 180, "sine", 0.5, "pluck");
    return d;
  },
  bat() {
    const d = buffer(0.3);
    tone(d, 0, 0.12, () => 1100, "sine", 0.8, "pluck");
    tone(d, 0, 0.2, () => 450, "tri", 0.5, "pluck");
    noiseBurst(d, 0, 0.03, 0.8, 7000, (t) => Math.exp(-t * 120));
    return d;
  },
  boing() {
    const d = buffer(0.8);
    tone(d, 0, 0.75, (t) => 180 + 140 * t + 90 * Math.sin(t * 40) * Math.exp(-t * 3), "sine", 1, "fade");
    return d;
  },
  snap() {
    const d = buffer(0.25);
    noiseBurst(d, 0, 0.05, 1, 8000, (t) => Math.exp(-t * 80));
    tone(d, 0, 0.18, (t) => 900 - 3000 * t, "tri", 0.6, "pluck");
    return d;
  },
  whoosh() {
    const d = buffer(0.45);
    noiseBurst(d, 0, 0.45, 1, 700, (t) => Math.pow(Math.sin(Math.PI * t / 0.45), 2));
    return d;
  },
  // Soft two-note bell for a new question (the old noise whoosh was harsh).
  next() {
    const d = buffer(0.9);
    tone(d, 0, 0.6, () => 784, "sine", 0.5, "pluck");
    tone(d, 0.12, 0.75, () => 1175, "sine", 0.4, "pluck");
    return d;
  },
  bonk() {
    const d = buffer(0.35);
    tone(d, 0, 0.3, (t) => 420 - 700 * t, "square", 0.7, "pluck");
    tone(d, 0, 0.25, () => 95, "sine", 0.8, "pluck");
    return d;
  },
  fanfare() {
    const d = buffer(1.3);
    const notes = [523, 659, 784, 1047];
    notes.forEach((f, i) => tone(d, i * 0.13, i === 3 ? 0.8 : 0.2, () => f, "square", 0.35, i === 3 ? "fade" : "pluck"));
    notes.forEach((f, i) => tone(d, i * 0.13, i === 3 ? 0.8 : 0.2, () => f / 2, "tri", 0.3, "pluck"));
    return d;
  },
  ding() {
    const d = buffer(0.5);
    tone(d, 0, 0.12, () => 1320, "square", 0.3, "pluck");
    tone(d, 0.08, 0.4, () => 1760, "square", 0.3, "pluck");
    return d;
  },
};

// ----- music: simple chiptune loops -----

const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12);

// Sections so the loop doesn't repeat every few seconds: A A B A C B, four bars each,
// with a quieter breakdown (no drums, no lead) in C.
const SECTIONS = [0, 0, 1, 0, 2, 1];
const ALT_PROG = { 1: [5, 7, 0, 7], 2: [9, 5, 7, 0] };

function song({ bpm, root, progression, scale, bars, seedVal, leadWave = "square", drums = true }) {
  seed = seedVal;
  const beat = 60 / bpm;
  const barLen = beat * 4;
  const d = buffer(barLen * bars);
  for (let b = 0; b < bars; b++) {
    const section = SECTIONS[Math.floor(b / 4) % SECTIONS.length];
    const prog = section === 0 ? progression : ALT_PROG[section].map((c) => (scale === "minor" && c === 9 ? 8 : c));
    const chord = prog[b % prog.length];
    const calm = section === 2;
    const t0 = b * barLen;
    // bass: root on each beat, octave on off-beats
    for (let q = 0; q < 8; q++) {
      const n = root + chord - 24 + (q % 2 ? 12 : 0);
      tone(d, t0 + q * beat / 2, beat / 2 * 0.9, () => NOTE(n), "tri", 0.35, "pluck");
    }
    // chord stabs
    for (const q of [1, 3]) {
      for (const iv of [0, 4, 7]) {
        const iv2 = scale === "minor" && iv === 4 ? 3 : iv;
        tone(d, t0 + q * beat, beat * 0.3, () => NOTE(root + chord + iv2), "square", 0.06, "pluck");
      }
    }
    // melody: pentatonic eighth notes, repeating every 2 bars
    const pent = scale === "minor" ? [0, 3, 5, 7, 10, 12] : [0, 2, 4, 7, 9, 12];
    if (b % 2 === 0) seed = seedVal + section * 101 + (b % 4) * 7;
    for (let q = 0; q < 8; q++) {
      if (rand() < (calm ? 0.7 : 0.3)) continue;
      const n = root + 12 + pent[Math.floor(rand() * pent.length)] + (chord > 5 ? 0 : 0);
      tone(d, t0 + q * beat / 2, beat / 2 * 0.85, () => NOTE(n), leadWave, 0.12, "pluck");
    }
    if (drums && !calm) {
      for (let q = 0; q < 4; q++) {
        tone(d, t0 + q * beat, 0.12, (t) => 120 - 400 * t, "sine", q % 2 ? 0 : 0.6, "pluck");
        if (q % 2) noiseBurst(d, t0 + q * beat, 0.12, 0.25, 5000, (t) => Math.exp(-t * 30));
        noiseBurst(d, t0 + q * beat + beat / 2, 0.04, 0.08, 9000, (t) => Math.exp(-t * 90));
      }
    }
  }
  return d;
}

const MUSIC = {
  soccer: () => song({ bpm: 132, root: 60, progression: [0, 5, 7, 5], scale: "major", bars: 48, seedVal: 11 }),
  dojo: () => song({ bpm: 112, root: 57, progression: [0, 3, 5, 3], scale: "minor", bars: 48, seedVal: 29, leadWave: "tri" }),
  baseball: () => song({ bpm: 140, root: 62, progression: [0, 7, 5, 7], scale: "major", bars: 48, seedVal: 53 }),
  boss: () => song({ bpm: 150, root: 52, progression: [0, 1, 0, 6], scale: "minor", bars: 48, seedVal: 71 }),
};

// Sounds that play often are kept quieter than the one-off hits.
const QUIET = { next: 0.3, whoosh: 0.45 };
for (const [name, make] of Object.entries(SFX)) {
  const file = path.join(outDir, `${name}.wav`);
  writeWav(file, make(), QUIET[name] || 0.9);
  console.log(`${name}.wav ${fs.statSync(file).size}`);
}

for (const [name, make] of Object.entries(MUSIC)) {
  const wav = path.join(tmpDir, `music_${name}.wav`);
  const mp3 = path.join(outDir, `music_${name}.mp3`);
  const data = make();
  for (let i = 0; i < data.length; i++) data[i] *= 0.7;
  writeWav(wav, data, 0.22);
  const r = spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-i", wav, "-ac", "1", "-b:a", "64k", mp3], { encoding: "utf8" });
  if (r.status !== 0) console.error(`ffmpeg failed for ${name}`, r.stderr);
  else console.log(`music_${name}.mp3 ${fs.statSync(mp3).size}`);
}
