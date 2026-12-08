// Microphone (Chrome speech recognition, English) and text-to-speech.

const Rec = typeof window !== "undefined" ? window.SpeechRecognition || window.webkitSpeechRecognition : null;

export const canListen = !!Rec;

export class Ear {
  constructor() {
    this.want = false;
    this.rec = null;
    this.onHeard = null; // (texts[], isFinal) => void
    this.onState = null; // (listening:boolean) => void
    this.restartTimer = null;
    this.dying = null; // a stopped session that has not ended yet
    this.onDenied = null; // () => void, when the mic is not allowed
    this.sign = 0; // when the browser last showed the session was alive
    this.stallMs = 10000; // a session silent this long is stuck: start a new one
    this.watchTimer = null;
  }

  start(onHeard) {
    this.onHeard = onHeard;
    this.want = true;
    this.sign = Date.now();
    this.spin();
    this.watch();
  }

  // A watchdog, in case the phone's recogniser gets stuck (as it may after a long
  // quiet spell such as a story or a video): it never starts and never ends, so the
  // mic looks on but hears nothing. A session gives a sign of life every few seconds (it starts,
  // hears something, or ends on its own after a quiet spell), so one that goes
  // quiet for longer is thrown away and a new one started.
  watch() {
    if (this.watchTimer) return;
    this.watchTimer = setInterval(() => {
      if (!this.want) return this.unwatch();
      const quiet = Date.now() - this.sign;
      if (this.rec && quiet > this.stallMs) {
        const rec = this.rec;
        this.rec = null;
        this.dying = null;
        this.onState && this.onState(false);
        try {
          rec.abort();
        } catch {}
        this.sign = Date.now();
        this.spin();
      } else if (!this.rec && quiet > 3000) {
        this.dying = null;
        this.sign = Date.now();
        this.spin();
      }
    }, 1000);
  }

  unwatch() {
    clearInterval(this.watchTimer);
    this.watchTimer = null;
  }

  // Starts one recognition session. The browser allows only one at a time, and one
  // that was just stopped takes a moment to end: starting again before it has ended
  // fails, which used to leave the mic off (as when a spoken word switches to the
  // multiple-choice question). So wait for the old one to end, and retry a failed start.
  spin() {
    if (!Rec || !this.want || this.rec) return;
    // A hidden page (screen off, another app) can't use the mic: try again soon.
    if (typeof document !== "undefined" && document.hidden) {
      clearTimeout(this.restartTimer);
      this.restartTimer = setTimeout(() => this.spin(), 1000);
      return;
    }
    if (this.dying) {
      clearTimeout(this.restartTimer);
      this.restartTimer = setTimeout(() => {
        this.dying = null;
        this.spin();
      }, 1000);
      return;
    }
    const rec = new Rec();
    rec.lang = "en-US";
    rec.interimResults = true;
    rec.continuous = false;
    rec.maxAlternatives = 5;
    rec.onresult = (e) => {
      if (this.rec !== rec) return;
      this.sign = Date.now();
      const res = e.results[e.results.length - 1];
      const texts = [];
      for (let i = 0; i < res.length; i++) texts.push(res[i].transcript);
      if (this.onHeard && this.want) this.onHeard(texts, res.isFinal);
    };
    rec.onstart = () => {
      if (this.rec !== rec) return;
      this.sign = Date.now();
      this.onState && this.onState(true);
    };
    rec.onerror = (e) => {
      // Mic blocked: stop asking again and again, and let the page fall back to Tap.
      // (A page that was hidden gets the same error: that is not a block.)
      const hidden = typeof document !== "undefined" && document.hidden;
      if (!hidden && e && (e.error === "not-allowed" || e.error === "service-not-allowed")) {
        this.want = false;
        if (this.onDenied) this.onDenied();
      }
    };
    rec.onend = () => {
      if (this.dying === rec) this.dying = null;
      if (this.rec === rec) {
        this.sign = Date.now();
        this.rec = null;
        this.onState && this.onState(false);
      }
      if (this.want && !this.rec) {
        clearTimeout(this.restartTimer);
        this.restartTimer = setTimeout(() => this.spin(), 150);
      }
    };
    this.rec = rec;
    try {
      rec.start();
    } catch {
      this.rec = null;
      clearTimeout(this.restartTimer);
      this.restartTimer = setTimeout(() => this.spin(), 400);
    }
  }

  stop() {
    this.want = false;
    this.unwatch();
    this.onHeard = null;
    clearTimeout(this.restartTimer);
    if (this.rec) {
      const rec = this.rec;
      this.rec = null;
      this.dying = rec;
      this.onState && this.onState(false);
      try {
        rec.abort();
      } catch {
        this.dying = null;
      }
    }
  }
}

let voices = [];
function loadVoices() {
  if (typeof speechSynthesis === "undefined") return;
  voices = speechSynthesis.getVoices();
}
if (typeof speechSynthesis !== "undefined") {
  loadVoices();
  speechSynthesis.onvoiceschanged = loadVoices;
}

function voiceFor(lang) {
  const want = { ko: "ko", ja: "ja", en: "en" }[lang] || "en";
  return voices.find((v) => v.lang && v.lang.toLowerCase().startsWith(want)) || null;
}

export function hasVoice(lang) {
  return !!voiceFor(lang);
}

function sayOne(text, lang) {
  return new Promise((resolve) => {
    if (typeof speechSynthesis === "undefined" || !text) return resolve();
    const u = new SpeechSynthesisUtterance(text);
    const v = voiceFor(lang);
    if (v) u.voice = v;
    u.lang = v ? v.lang : lang === "en" ? "en-US" : lang;
    u.rate = lang === "en" ? 1 : 0.8;
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      resolve();
    };
    u.onend = finish;
    u.onerror = finish;
    setTimeout(finish, 2500 + text.length * 120);
    speechSynthesis.speak(u);
  });
}

// Recorded clips live in audio/<lang>/<name>.mp3 and play through Web Audio, which
// keeps working after the first tap even when the clip starts from a timer (phone
// browsers block <audio> that starts without a tap). A clip that is missing or
// fails falls back to the phone's own voice.
const AC = typeof window !== "undefined" ? window.AudioContext || window.webkitAudioContext : null;
let ctx = null;
let current = null;
const buffers = new Map(); // url -> Promise<AudioBuffer|null>

// Call from a tap: phones only let sound start after the page was touched.
export function unlockAudio() {
  if (!AC) return;
  if (!ctx) ctx = new AC();
  if (ctx.state !== "running") ctx.resume().catch(() => {});
  if (!unlockAudio.done) {
    unlockAudio.done = true;
    const src = ctx.createBufferSource();
    src.buffer = ctx.createBuffer(1, 1, 22050);
    src.connect(ctx.destination);
    src.start(0);
  }
}

export function preloadClip(url) {
  if (!url || !AC) return Promise.resolve(null);
  if (!ctx) ctx = new AC();
  if (!buffers.has(url)) {
    buffers.set(
      url,
      fetch(url)
        .then((r) => (r.ok ? r.arrayBuffer() : null))
        .then((data) => (data ? new Promise((res, rej) => ctx.decodeAudioData(data, res, rej)) : null))
        .catch(() => null)
    );
  }
  return buffers.get(url);
}

async function playClip(url) {
  if (!url || !AC) return false;
  const buf = await preloadClip(url);
  if (!buf) return false;
  if (ctx.state !== "running") {
    try {
      await ctx.resume();
    } catch {}
  }
  if (ctx.state !== "running") return false;
  return new Promise((resolve) => {
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(ctx.destination);
    let done = false;
    const finish = (ok) => {
      if (done) return;
      done = true;
      if (current === src) current = null;
      resolve(ok);
    };
    src.onended = () => finish(true);
    current = src;
    current.finish = finish;
    setTimeout(() => finish(true), buf.duration * 1000 + 1500);
    src.start(0);
  });
}

// Speaks a list of [text, lang, clip] parts in order. The clip plays when it exists;
// otherwise the phone voice reads the text, skipping foreign parts it has no voice for.
let speakGen = 0;
let sink = null;
// When set, speech goes to sink(parts) (the TV) instead of the phone speaker.
export function setSpeakSink(fn) {
  sink = fn;
}

// How long a clip runs, in ms, or 0 when it can't be loaded.
export async function clipMs(url) {
  const buf = await preloadClip(url);
  return buf ? buf.duration * 1000 : 0;
}

export async function speak(parts) {
  hush();
  const gen = speakGen;
  if (sink) {
    await sink(parts, () => gen !== speakGen);
    return;
  }
  for (const [text, lang, clip] of parts) {
    if (text === PAUSE) {
      await new Promise((r) => setTimeout(r, lang));
      if (gen !== speakGen) return;
      continue;
    }
    const played = await playClip(clip);
    if (gen !== speakGen) return;
    if (played) continue;
    if (lang !== "en" && !hasVoice(lang)) continue;
    await sayOne(String(text).replace(/[()]/g, ""), lang);
    if (gen !== speakGen) return;
  }
}

export function hush() {
  speakGen += 1;
  if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
  if (current) {
    const c = current;
    current = null;
    try {
      c.stop();
    } catch {}
    if (c.finish) c.finish(false);
  }
}

// File names for recorded clips, shared with the recording list generator.
// slow: true for the slow copy, or "syl" for the syllable-by-syllable copy.
export function clipName(term, lang, slow = false) {
  const base = term.id.replace(":", "-");
  const kind = slow === "syl" ? "-syl" : slow ? "-slow" : "";
  return `audio/${lang}${kind}/${base}.mp3`;
}

// A pause between spoken parts.
export const PAUSE = "__pause__";

// Sound test for grown-up settings: Web Audio, then a plain <audio> element, then the
// phone voice. Returns a short report of what each step did.
export async function soundCheck(url) {
  const lines = [];
  unlockAudio();
  let res = null;
  try {
    res = await fetch(url, { cache: "no-store" });
    lines.push(`file ${res.status}`);
  } catch (e) {
    lines.push(`file failed (${e.message})`);
  }
  lines.push(`webaudio ${ctx ? ctx.state : "none"}`);
  buffers.delete(url);
  const ok1 = await playClip(url);
  lines.push(`clip ${ok1 ? "played" : "failed"}`);
  const ok2 = await new Promise((resolve) => {
    const a = new Audio(url);
    a.onended = () => resolve("played");
    a.onerror = () => resolve("error");
    a.play().catch((e) => resolve(`blocked (${e.name})`));
    setTimeout(() => resolve("timeout"), 5000);
  });
  lines.push(`backup ${ok2}`);
  const v = typeof speechSynthesis !== "undefined";
  if (v) await sayOne("Hello", "en");
  lines.push(`voice ${v ? "spoke" : "none"}`);
  lines.push(navigator.userAgent.replace(/Mozilla\/5.0 /, "").slice(0, 120));
  return lines.join(" · ");
}
