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
    this.onDenied = null; // () => void, when the mic is not allowed
  }

  start(onHeard) {
    this.onHeard = onHeard;
    this.want = true;
    this.spin();
  }

  spin() {
    if (!Rec || !this.want || this.rec) return;
    const rec = new Rec();
    rec.lang = "en-US";
    rec.interimResults = true;
    rec.continuous = false;
    rec.maxAlternatives = 5;
    rec.onresult = (e) => {
      const res = e.results[e.results.length - 1];
      const texts = [];
      for (let i = 0; i < res.length; i++) texts.push(res[i].transcript);
      if (this.onHeard && this.want) this.onHeard(texts, res.isFinal);
    };
    rec.onstart = () => this.onState && this.onState(true);
    rec.onerror = (e) => {
      // Mic blocked: stop asking again and again, and let the page fall back to Tap.
      if (e && (e.error === "not-allowed" || e.error === "service-not-allowed")) {
        this.want = false;
        if (this.onDenied) this.onDenied();
      }
    };
    rec.onend = () => {
      this.rec = null;
      this.onState && this.onState(false);
      if (this.want) {
        clearTimeout(this.restartTimer);
        this.restartTimer = setTimeout(() => this.spin(), 150);
      }
    };
    this.rec = rec;
    try {
      rec.start();
    } catch {
      this.rec = null;
    }
  }

  stop() {
    this.want = false;
    this.onHeard = null;
    clearTimeout(this.restartTimer);
    if (this.rec) {
      try {
        this.rec.abort();
      } catch {}
      this.rec = null;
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

// Recorded clips live in audio/<lang>/<name>.mp3. A clip that is missing or fails
// falls back to the phone's own voice.
let clipPlayer = null;
const missingClips = new Set();

function playClip(url) {
  return new Promise((resolve) => {
    if (!url || typeof Audio === "undefined" || missingClips.has(url)) return resolve(false);
    const a = new Audio(url);
    clipPlayer = a;
    let done = false;
    const finish = (ok) => {
      if (done) return;
      done = true;
      if (clipPlayer === a) clipPlayer = null;
      resolve(ok);
    };
    a.onended = () => finish(true);
    a.onerror = () => {
      missingClips.add(url);
      finish(false);
    };
    setTimeout(() => finish(true), 8000);
    a.play().catch(() => finish(false));
  });
}

// Speaks a list of [text, lang, clip] parts in order. The clip plays when it exists;
// otherwise the phone voice reads the text, skipping foreign parts it has no voice for.
export async function speak(parts) {
  hush();
  for (const [text, lang, clip] of parts) {
    if (await playClip(clip)) continue;
    if (lang !== "en" && !hasVoice(lang)) continue;
    await sayOne(String(text).replace(/[()]/g, ""), lang);
  }
}

export function hush() {
  if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
  if (clipPlayer) {
    try {
      clipPlayer.pause();
    } catch {}
    clipPlayer = null;
  }
}

// File names for recorded clips, shared with the recording list generator.
export function clipName(term, lang) {
  const base = term.id.replace(":", "-");
  return `audio/${lang}/${base}.mp3`;
}
