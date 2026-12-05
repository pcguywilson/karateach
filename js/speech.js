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
    rec.onerror = () => {};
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

// Speaks a list of [text, lang] parts in order. Foreign parts are skipped when the
// phone has no voice for that language.
export async function speak(parts) {
  if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
  for (const [text, lang] of parts) {
    if (lang !== "en" && !hasVoice(lang)) continue;
    await sayOne(String(text).replace(/[()]/g, ""), lang);
  }
}

export function hush() {
  if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
}
