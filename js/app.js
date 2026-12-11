// Karateach phone controller. The phone owns the game: questions, timer, score,
// speech and profiles. The TV only draws the snapshot this file sends.

import { BELTS, MIXES, beltIndex, mixById, testInfo } from "./terms.js";
import { Picker, setDistractorBelts, makeQuestion, sayFallback, starsFor, termById, testProgress, poolsFor, makeMatchBoard, nextMatchQuestion, MATCHED, allWays, WAY_NAMES, isMastered, waysToMaster } from "./engine.js";
import { matchesAnswer, parsePick, matchChoice, normalize } from "./voice.js";
import { Link } from "./link.js";
import { fetchPlayers, pushPlayer, deletePlayer as deleteSaved, mergePlayers, playerKey } from "./cloud.js";
import { Ear, canListen, speak, hush as hushPhone, clipName, unlockAudio, preloadClip, PAUSE, soundCheck, setSpeakSink, clipMs } from "./speech.js";
import { OPENING, FINALE, PIECES, midFor, wonFor, storyClip, nextVideo } from "./story.js";
import { HOWTO, howtoClip } from "./howto.js";

export const GAMES = [
  { id: "soccer", name: "Soccer Penalty Kicks", layout: "pick4", built: true },
  { id: "boards", name: "Board Breaking", layout: "pick4", built: true },
  { id: "baseball", name: "Baseball Batting", layout: "say", built: true },
  { id: "basketball", name: "Basketball Free Throws", layout: "pick4", built: true },
  { id: "kart", name: "Go-Kart Race", layout: "pick4", built: true },
  { id: "sumo", name: "Sumo Push", layout: "pick4", built: true },
  { id: "dodgeball", name: "Dodgeball", layout: "pick4", built: true },
  { id: "ninja", name: "Ninja Stars", layout: "match", built: true },
];

const QUESTIONS_PER_GAME = 7;
const OOPS_MS = 1600;
const BOSS_HP = 6;
// Speed, set in grown-up settings: answer time, and how long each screen stays up.
const SPEEDS = {
  relaxed: { label: "Relaxed", answer: 15000, boss: 9000, linger: 1800, reveal: 2500 },
  normal: { label: "Normal", answer: 8000, boss: 5000, linger: 600, reveal: 1200 },
  quick: { label: "Quick", answer: 6000, boss: 4000, linger: 0, reveal: 600 },
};
function speed() {
  return SPEEDS[store.speed] || SPEEDS.relaxed;
}
const HIT_MS = { sumo: 1800, dodgeball: 2000, basketball: 2000, kart: 2000, soccer: 2400, boards: 1800, baseball: 2200, boss: 1600, revenge: 1800 };
const MISS_MS = 3200;
const CELE_MS = 3000;
const STORE_KEY = "karateach-v1";

// ---------- storage ----------

function loadStore() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORE_KEY) || "null");
    if (raw && Array.isArray(raw.players)) return raw;
  } catch {}
  return { players: [], current: null, code: "", mode: canListen ? "voice" : "tap", unlockAll: false };
}

const store = loadStore();
function writeStore() {
  localStorage.setItem(STORE_KEY, JSON.stringify(store));
}
function save() {
  const p = player();
  if (p) {
    p.updated = Date.now();
    pushPlayer(store.code, p);
  }
  writeStore();
}

// Players saved on the relay by name: a new phone picks them up, and this phone's
// players are uploaded if the relay has none or an older copy.
let cloudPlayers = [];
async function syncPlayers() {
  const list = await fetchPlayers(store.code);
  cloudPlayers = list;
  const changed = mergePlayers(store.players, list);
  for (const p of store.players) {
    const r = list.find((x) => playerKey(x.name) === playerKey(p.name));
    if (!r || (p.updated || 0) > (r.updated || 0)) {
      if (!p.updated) p.updated = Date.now();
      pushPlayer(store.code, p, 0);
    }
  }
  writeStore();
  if (changed && S && S.screen !== "play") render();
}

function player() {
  return store.players.find((p) => p.id === store.current) || null;
}

function newPlayer(name, belt) {
  const p = {
    id: `p${Date.now()}`,
    name: name.trim().slice(0, 14) || "Player",
    belt,
    test: nextTestFor(belt),
    coins: 0,
    color: 0,
    stars: {},
    mastery: {},
    missWeights: {},
    stripes: {},
  };
  store.players.push(p);
  store.current = p.id;
  save();
  return p;
}

function nextTestFor(belt) {
  const i = beltIndex(belt);
  const next = BELTS[i + 1];
  return next && next.playable ? next.id : BELTS[Math.max(0, Math.min(i, 4))].id;
}

// Belt shown on his character: his real belt, plus the stripe once earned.
function shownBelt(p) {
  if (p.stripes && p.stripes.bluestripe && p.belt === "green") return "bluestripe";
  return p.belt;
}

function unlocked(p, idx) {
  const g = GAMES[idx];
  if (!g.built) return false;
  if (store.unlockAll || idx === 0) return true;
  const prev = GAMES[idx - 1];
  return (p.stars[prev.id] || 0) >= 1;
}

// ---------- state ----------

const link = new Link({ onStatus: (s) => setLinkStatus(s) });
link.setCode(store.code);
const ear = new Ear();

let S = { screen: store.code ? (player() ? "games" : "players") : "connect" };
setTimeout(syncPlayers, 0);
let timers = [];
let evId = 0;
let qid = 0;
let linkStatus = "";

function later(ms, fn) {
  const t = setTimeout(fn, ms);
  timers.push(t);
  return t;
}
function clearTimers() {
  timers.forEach(clearTimeout);
  timers = [];
}

function setLinkStatus(s) {
  linkStatus = s;
  const el = document.querySelector("#linkStatus");
  if (el) el.textContent = s || (link.code ? `TV ${link.code}` : "No TV");
}

// ---------- TV snapshots ----------

function hud() {
  const p = player();
  const sess = S.sess;
  return {
    n: p ? p.name : "",
    belt: p ? shownBelt(p) : "green",
    coins: p ? p.coins : 0,
    streak: sess ? sess.streak : 0,
    qn: sess ? sess.qn : 0,
    qt: sess ? sess.qt : 0,
    right: sess ? sess.right : 0,
    hp: sess && sess.game === "boss" ? sess.hp : -1,
    hpMax: BOSS_HP,
    mic: !!S.listening,
    music: store.music !== false,
    art: store.oldArt ? "old" : "",
  };
}

let lastTv = null;
function tv(x) {
  lastTv = x;
  link.send({ ...x, h: hud(), say: S.say || null });
}

// ---------- voice on the TV ----------
// The phone sends clip addresses and the TV plays them. The phone waits as long as
// the clips run, so the game keeps its timing.
const PAGE_BASE = new URL(".", location.href).href;
const PAUSE_CLIP = { 500: "audio/sfx/pause-500.mp3", 700: "audio/sfx/pause-700.mp3", 1000: "audio/sfx/pause-1000.mp3" };
let sayId = 0;

async function speakOnTv(parts, cancelled) {
  const urls = [];
  let total = 0;
  for (const [text, lang, clip] of parts) {
    const file = text === PAUSE ? PAUSE_CLIP[lang] || PAUSE_CLIP[500] : clip;
    if (!file) continue;
    const ms = await clipMs(file);
    if (!ms) continue;
    urls.push(new URL(file, PAGE_BASE).href);
    total += ms;
  }
  if (cancelled() || !urls.length) return;
  S.say = { id: ++sayId, urls };
  if (lastTv) tv(lastTv);
  // Allow for the relay and the TV starting the stream.
  const end = Date.now() + total + 900;
  while (Date.now() < end && !cancelled()) await new Promise((r) => setTimeout(r, 100));
}

function hush() {
  hushPhone();
  if (S.say && S.say.urls.length) S.say = { id: ++sayId, urls: [] };
}

function applySoundOut() {
  setSpeakSink(store.soundOn === "phone" ? null : speakOnTv);
}

function tvMenu(title, sub, items) {
  tv({ s: "menu", g: "", t: title, st: sub, items });
}

function tvEvent(kind, extra = {}) {
  evId += 1;
  S.ev = { id: evId, k: kind, ...extra };
  return S.ev;
}

function tvQuestion() {
  const q = S.q;
  const sess = S.sess;
  tv({
    s: "q",
    g: sess.game,
    t: sess.title,
    q: {
      id: q.qid,
      p: q.prompt,
      sub: q.sub,
      lay: q.kind === "say" ? "say" : q.choices.length === 4 ? "pick4" : "pick2",
      ch: q.choices,
      lab: q.lab || "num",
      dur: q.dur,
      heard: S.heard || "",
    },
    ev: S.ev || null,
  });
}

// ---------- session flow ----------

function startSession() {
  const p = player();
  const mix = mixById(p.test);
  setDistractorBelts(mix ? mix.belts : null);
  S.session = {
    picker: new Picker(p.test, { missWeights: p.missWeights }),
    misses: [],
    // The way each missed word was asked, so Revenge asks it the same way.
    missWays: {},
    gamesPlayed: 0,
  };
}

function startGame(gameId) {
  const p = player();
  if (!S.session) startSession();
  const isBoss = gameId === "boss";
  const isRevenge = gameId === "revenge";
  const g = GAMES.find((x) => x.id === gameId);
  let list = null;
  if (isRevenge) list = S.session.misses.slice();
  S.sess = {
    game: gameId,
    title: isBoss ? "Boss: Sensei Grumbles" : isRevenge ? "Revenge Round" : g.name,
    layout: isBoss ? "mix" : isRevenge ? "pick4" : g.layout,
    qn: 0,
    qt: isBoss ? 0 : isRevenge ? list.length : QUESTIONS_PER_GAME,
    right: 0,
    streak: 0,
    hp: BOSS_HP,
    list,
    missedHere: 0,
    heroShown: false,
    // The story break comes after question 3 or 4 of a regular game.
    midAt: isBoss || isRevenge ? 0 : 3 + Math.floor(Math.random() * 2),
  };
  S.ev = null;
  S.q = null;
  S.screen = "play";
  if (!isRevenge) S.session.picker.newGame();
  const story = p.story || (p.story = {});
  if (!story.opening && !isRevenge) {
    story.opening = true;
    save();
    return playStory(OPENING, intro);
  }
  intro();
}

// ----- story breaks -----
let storyId = 0;
// Story clips made in Grok (videos/story, narration mixed in) replace the cartoon
// version of a scene when one exists.
let storyVideos = {};
fetch("videos/story/index.json", { cache: "no-cache" })
  .then((r) => (r.ok ? r.json() : {}))
  .then((j) => (storyVideos = j || {}))
  .catch(() => {});

function playStory(scene, then) {
  clearTimers();
  ear.stop();
  S.listening = false;
  const sess = S.sess;
  S.phase = "story";
  S.story = { scene, then, sess };
  const clip = storyVideos[scene.id];
  if (clip) {
    hush();
    tv({ s: "video", g: sess ? sess.game : "", vid: { id: ++storyId, url: new URL(clip.file, PAGE_BASE).href, full: true } });
    render();
    later(clip.secs * 1000 + 1500, finishStory);
    return;
  }
  tv({ s: "story", g: sess ? sess.game : "", st: { ...scene.tv, id: ++storyId, cap: scene.cap || scene.text } });
  render();
  const t0 = Date.now();
  const minMs = scene.tv.dur * 1000;
  later(minMs + 25000, finishStory);
  speak([[scene.text, "en", storyClip(scene.id)]]).then(() => {
    if (!S.story || S.story.scene !== scene) return;
    later(Math.max(1200, minMs - (Date.now() - t0)), finishStory);
  });
}

function playVideo(v, then) {
  clearTimers();
  ear.stop();
  hush();
  S.listening = false;
  const sess = S.sess;
  const scene = { id: v.id, text: v.title, cap: v.title, video: true };
  S.phase = "story";
  S.story = { scene, then, sess };
  tv({ s: "video", g: sess ? sess.game : "", vid: { id: ++storyId, url: new URL(v.file, PAGE_BASE).href, title: v.title, credit: v.credit } });
  render();
  // Allow a few seconds for the TV to start the stream.
  later(v.secs * 1000 + 3500, finishStory);
}

function finishStory() {
  const st = S.story;
  if (!st) return;
  S.story = null;
  clearTimers();
  hush();
  if (S.sess !== st.sess) return;
  getReady(st.then);
}

// After a story, video or funny clip: a short "Get ready!" over the game before the
// next question, so it doesn't pop up the moment the clip ends.
function getReady(then) {
  const sess = S.sess;
  clearTimers();
  ear.stop();
  S.listening = false;
  S.phase = "ready";
  tv({ s: "intro", g: sess.game, t: sess.title, how: "Next question coming up!" });
  render();
  later(2500, () => {
    if (S.sess === sess && S.phase === "ready") then();
  });
}

// How to play: shown on the TV, spoken the first time each game comes up in a session.
function intro() {
  const sess = S.sess;
  clearTimers();
  S.phase = "intro";
  const text = HOWTO[sess.game] || "";
  tv({ s: "intro", g: sess.game, t: sess.title, how: text });
  render();
  const heard = S.session.howtoHeard || (S.session.howtoHeard = {});
  const begin = () => {
    if (S.phase === "intro" && S.sess === sess) nextQuestion();
  };
  if (heard[sess.game] || !text) {
    later(3000, begin);
    return;
  }
  heard[sess.game] = true;
  later(30000, begin);
  speak([[text, "en", howtoClip(sess.game)]]).then(() => later(700, begin));
}

function pickLayout(sess) {
  if (sess.layout !== "mix") return sess.layout;
  const r = Math.random();
  // Four choices or saying it: two choices would be a coin flip.
  return r < 0.65 ? "pick4" : "say";
}

function nextQuestion() {
  const sess = S.sess;
  clearTimers();
  if (sess.game === "boss" ? sess.hp <= 0 : sess.qn >= sess.qt) return endGame();
  if (sess.midAt && sess.qn === sess.midAt && !sess.midDone) {
    sess.midDone = true;
    const p = player();
    const turns = (p.story || (p.story = {})).turns || (p.story.turns = {});
    // Breaks take turns: a story scene, then a real martial arts video.
    const story = p.story;
    story.breaks = (story.breaks || 0) + 1;
    const seen = story.videos || (story.videos = []);
    const v = nextVideo(seen);
    // A video only when there's one he hasn't seen; otherwise a story scene.
    if (story.breaks % 2 === 0 && !seen.includes(v.id)) {
      seen.push(v.id);
      save();
      return playVideo(v, nextQuestion);
    }
    const scene = midFor(sess.game, turns[sess.game] || 0);
    turns[sess.game] = (turns[sess.game] || 0) + 1;
    save();
    if (scene) return playStory(scene, nextQuestion);
  }
  sess.qn += 1;
  let q;
  if (sess.layout === "match") q = nextMatch(sess);
  else {
    const term = sess.list ? termById(sess.list[sess.qn - 1]) : S.session.picker.next();
    // A missed word comes back asked the same way he missed it.
    const force = sess.list ? (S.session.missWays || {})[term.id] : S.session.picker.forcedWay;
    const m = player().mastery[term.id];
    q = makeQuestion(term, pickLayout(sess), Math.random, (m && m.ways) || {}, force || null);
  }
  q.tries = 0;
  if (q.kind === "say" && store.mode === "tap") q = sayFallback(q);
  q.qid = ++qid;
  q.dur = sess.game === "boss" && q.kind !== "say" ? speed().boss : speed().answer;
  q.lab = labelStyle(sess.game, q);
  preloadAnswer(q);
  S.q = q;
  S.heard = "";
  S.phase = "ask";
  S.ev = null;
  armTimer();
  listen();
  render();
  tvQuestion();
}

// Ninja Stars: a board of four words matched one at a time, then a fresh board.
function nextMatch(sess) {
  let q = sess.board ? nextMatchQuestion(sess.board) : null;
  if (!q) {
    const terms = [];
    const words = new Set();
    // The last board holds only as many words as there are questions left, so every
    // word on it gets asked.
    const size = Math.max(1, Math.min(4, sess.qt - sess.qn + 1));
    for (let i = 0; i < 40 && words.size < size; i++) {
      const t = S.session.picker.next();
      if (t.kind !== "term" || words.has(t.en)) continue;
      words.add(t.en);
      terms.push(t);
    }
    sess.board = makeMatchBoard(terms);
    q = nextMatchQuestion(sess.board);
  }
  return q;
}

// Each multiple-choice question is labelled with numbers or with directions, never both.
const NUMBER_ANSWER = /^(one|two|three|four|five|six|seven|eight|nine|ten)$/;
function hasNumberAnswers(q) {
  return (q.choices || []).some((c) => NUMBER_ANSWER.test(normalize(c).join(" ")));
}

function labelStyle(game, q) {
  // When the answers are numbers (counting words), number labels would be confusing.
  if (q && hasNumberAnswers(q)) return "dir";
  // Games with the answers in a row along the screen are numbered 1 to 4.
  if (ROW_GAMES.includes(game)) return "num";
  return Math.random() < 0.5 ? "num" : "dir";
}

const ROW_GAMES = ["kart", "baseball", "dodgeball", "sumo", "boards", "revenge"];
const DIRS = { 4: ["North", "West", "East", "South"], 2: ["Left", "Right"] };
function choiceLabel(q, i) {
  const n = q.choices.length;
  return q.lab === "dir" ? DIRS[n][i] : String(i + 1);
}

function answerParts(q) {
  const term = termById(q.termId);
  if (term.kind === "fact") return [[term.a, "en", clipName(term, "en")]];
  if (q.speak.lang === "en") return [[term.en, "en", clipName(term, "en")]];
  // Three times through: the word at normal speed (then its meaning), slowly, then
  // syllable by syllable.
  const lang = q.speak.lang;
  return [
    [term[lang], lang, clipName(term, lang)],
    [PAUSE, 500],
    [term.en, "en", clipName(term, "en")],
    [PAUSE, 700],
    [term[lang], lang, clipName(term, lang, true)],
    [PAUSE, 500],
    [term[lang], lang, clipName(term, lang, "syl")],
  ];
}

// After a right answer: the word and its meaning once, while the win plays.
function confirmParts(q) {
  const term = termById(q.termId);
  if (term.kind === "fact") return [[term.a, "en", clipName(term, "en")]];
  if (q.speak.lang === "en") return [[term.en, "en", clipName(term, "en")]];
  const lang = q.speak.lang;
  return [[term[lang], lang, clipName(term, lang)], [PAUSE, 500], [term.en, "en", clipName(term, "en")]];
}

function preloadAnswer(q) {
  for (const [, , clip] of answerParts(q)) if (clip) preloadClip(clip);
}

function armTimer() {
  const q = S.q;
  q.deadline = Date.now() + q.dur;
  later(q.dur, () => {
    if (S.phase !== "ask" || S.q !== q) return;
    if (q.kind === "say") return toFallback();
    judge(false, -1);
  });
}

function toFallback() {
  clearTimers();
  const q = sayFallback(S.q);
  q.qid = ++qid;
  q.dur = speed().answer;
  q.wasSay = true;
  q.lab = labelStyle(S.sess.game, q);
  S.q = q;
  S.heard = "";
  armTimer();
  listen();
  render();
  tvQuestion();
}

function listen() {
  ear.stop();
  S.listening = false;
  if (store.mode !== "voice" || !canListen) return;
  const q = S.q;
  ear.onState = (on) => {
    S.listening = on;
    const el = document.querySelector("#mic");
    if (el) el.classList.toggle("on", on);
  };
  ear.onDenied = () => {
    toast("Mic is blocked here. Switched to Tap.");
    setMode("tap");
  };
  ear.start((texts, isFinal) => {
    if (S.phase !== "ask" || S.q !== q) return;
    S.heard = texts[0] || "";
    showHeard();
    if (q.kind === "say") {
      if (texts.some((t) => matchesAnswer(t, q.accept))) return judge(true, -1);
      if (isFinal) {
        q.tries += 1;
        tvQuestion();
        if (q.tries >= 2) toFallback();
      }
      return;
    }
    // Saying a tile's exact words wins, so "four" picks the tile that says Four.
    for (const t of texts) {
      const said = normalize(t).join(" ");
      const exact = said ? q.choices.findIndex((c) => normalize(c).join(" ") === said) : -1;
      if (exact >= 0) return judge(exact === q.correct, exact);
    }
    for (const t of texts) {
      const pick = parsePick(t, q.choices.length);
      if (pick >= 0) return judge(pick === q.correct, pick);
    }
    if (isFinal) {
      // He can also say the word on the tile itself.
      const said = matchChoice(texts, q.choices.map((c) => (c === MATCHED ? "" : c)));
      if (said >= 0) return judge(said === q.correct, said);
      tvQuestion();
    }
  });
}

function showHeard() {
  const el = document.querySelector("#heard");
  if (el) el.textContent = S.heard ? `“${S.heard}”` : "";
}

function tap(i) {
  if (S.phase !== "ask") return;
  judge(i === S.q.correct, i);
}

function record(term, right, way) {
  const p = player();
  const m = p.mastery[term] || { right: 0, wrong: 0, last: null };
  if (right) m.right += 1;
  else m.wrong += 1;
  if (way) {
    const ways = m.ways || (m.ways = {});
    const w = ways[way] || (ways[way] = { right: 0, wrong: 0 });
    if (right) w.right += 1;
    else w.wrong += 1;
  }
  m.last = right;
  p.mastery[term] = m;
  const w = p.missWeights[term] || 0;
  if (right) {
    if (w > 0) p.missWeights[term] = w - 1;
    if (p.missWeights[term] === 0) delete p.missWeights[term];
  } else p.missWeights[term] = Math.min(3, w + 1);
}

// ----- funny reaction clips (videos/react, listed in index.json) -----
// After some answers the TV plays a few-second clip that fits the game: a dodge
// or a goal after a right answer, a bonk or a pratfall after a wrong one.
// Right answers get a clip now and then; a miss shows the answer first and only
// rarely a clip after it.
const REACT_CHANCE = { right: 0.25, wrong: 0.12 };
let reactions = {};
const lastReact = {};
fetch("videos/react/index.json", { cache: "no-cache" })
  .then((r) => (r.ok ? r.json() : {}))
  .then((j) => (reactions = j || {}))
  .catch(() => {});

function maybeReact(game, kind, then) {
  // The Revenge round happens in the dojo, so it borrows the board-breaking clips.
  if (game === "revenge") game = "boards";
  const list = (reactions[game] && reactions[game][kind]) || [];
  if (!list.length || Math.random() >= (REACT_CHANCE[kind] || 0)) return then();
  const key = `${game}-${kind}`;
  const pool = list.length > 1 ? list.filter((c) => c.file !== lastReact[key]) : list;
  const clip = pool[Math.floor(Math.random() * pool.length)];
  lastReact[key] = clip.file;
  const q = S.q;
  tv({ s: "video", g: game, vid: { id: ++storyId, url: new URL(clip.file, PAGE_BASE).href, full: true } });
  later(clip.secs * 1000 + 1200, () => {
    if (S.q === q) getReady(then);
  });
}

function judge(right, pick) {
  const sess = S.sess;
  const q = S.q;
  ear.stop();
  S.listening = false;
  clearTimers();
  S.phase = "result";
  const p = player();
  record(q.termId, right, q.way);
  if (sess.board && q.answer && !sess.board.matched.includes(q.answer)) sess.board.matched.push(q.answer);
  if (right) {
    sess.right += 1;
    sess.streak += 1;
    p.coins += 10 + (sess.streak >= 3 ? 5 : 0);
    if (sess.game === "boss") sess.hp -= 1;
    const bossDone = sess.game === "boss" && sess.hp <= 0;
    tvEvent(bossDone ? "bossfall" : sess.game === "boss" ? "bosshit" : "hit", { pick, ok: q.correct });
    save();
    render();
    tvQuestion();
    const wait = (bossDone ? 3600 : HIT_MS[sess.game] || 1800) + speed().linger;
    const said = speak(confirmParts(q));
    later(wait, () => said.then(() => {
      if (S.q !== q || S.phase !== "result") return;
      if (!bossDone && (sess.streak === 3 || sess.streak === 5)) {
        celebrate(sess.streak === 3 ? "3 in a row!" : "5 in a row!", nextQuestion);
      } else if (!bossDone) maybeReact(sess.game, "right", nextQuestion);
      else nextQuestion();
    }));
  } else {
    sess.streak = 0;
    sess.missedHere += 1;
    if (!S.session.misses.includes(q.termId)) S.session.misses.push(q.termId);
    if (q.way) (S.session.missWays || (S.session.missWays = {}))[q.termId] = q.way;
    if (sess.game !== "revenge") S.session.picker.missed(termById(q.termId), q.way || null);
    // The hero cutscene is a treat: at most once a game, the rest are a quick "Oops".
    const big = !sess.heroShown && Math.random() < (sess.missedHere >= 2 ? 0.5 : 0.2);
    if (big) sess.heroShown = true;
    tvEvent("miss", { pick, ok: q.correct, big, sc: Math.floor(Math.random() * 4) });
    save();
    render();
    tvQuestion();
    later((big ? MISS_MS : OOPS_MS) + speed().linger / 2, () => {
      if (S.q === q && S.phase === "result") reveal();
    });
  }
}

function reveal() {
  const q = S.q;
  const term = termById(q.termId);
  S.phase = "reveal";
  const word = term.kind === "fact" ? term.a : q.speak.lang === "en" ? term.en : term[q.speak.lang];
  const en = term.kind === "fact" ? term.q : term.en;
  const langName = term.kind === "fact" ? "" : { ko: "Korean", ja: "Japanese" }[q.speak.lang];
  tv({ s: "reveal", g: S.sess.game, t: S.sess.title, rv: { w: word, en, lang: langName } });
  render();
  const parts = answerParts(q);
  // Spoken answer, a short breath, then move on by itself.
  speak(parts).then(() => {
    if (S.phase !== "reveal" || S.q !== q) return;
    later(speed().reveal, () => {
      if (S.phase === "reveal" && S.q === q) maybeReact(S.sess.game, "wrong", nextQuestion);
    });
  });
}

// Grown-up override: the last answer counts as right.
function override() {
  if (!S.sess || !S.q) return;
  if (S.phase === "ask") {
    judge(true, S.q.correct);
    return;
  }
  if (S.phase !== "reveal" && !(S.phase === "result" && S.ev && S.ev.k === "miss")) return;
  hush();
  clearTimers();
  const sess = S.sess;
  const p = player();
  const term = S.q.termId;
  const m = p.mastery[term];
  if (m) {
    m.wrong = Math.max(0, m.wrong - 1);
    m.right += 1;
    m.last = true;
    const w = m.ways && S.q.way && m.ways[S.q.way];
    if (w) {
      w.wrong = Math.max(0, w.wrong - 1);
      w.right += 1;
    }
  }
  if (p.missWeights[term]) {
    p.missWeights[term] -= 1;
    if (p.missWeights[term] <= 0) delete p.missWeights[term];
  }
  S.session.misses = S.session.misses.filter((x) => x !== term);
  S.session.picker.returning = S.session.picker.returning.filter((r) => r.id !== term);
  sess.right += 1;
  sess.missedHere = Math.max(0, sess.missedHere - 1);
  p.coins += 10;
  if (sess.game === "boss") sess.hp -= 1;
  save();
  toast("Marked right");
  nextQuestion();
}

function celebrate(text, then, scene = Math.floor(Math.random() * 4), ms = CELE_MS) {
  clearTimers();
  S.phase = "cele";
  tv({ s: "cele", g: S.sess ? S.sess.game : "", t: text, ev: tvEvent("cele", { sc: scene }) });
  render();
  later(ms, then);
}

// Every question right: the game's own victory video (videos/react/<game>-perfect-*.mp4)
// when there is one, then the biggest celebration the TV has (scene 4, longer).
let lastPerfect = "";
function perfectParty(game, text, then) {
  const party = () => celebrate(text, then, 4, 6000);
  if (game === "revenge") game = "boards";
  const list = (reactions[game] && reactions[game].perfect) || [];
  if (!list.length) return party();
  const pool = list.length > 1 ? list.filter((c) => c.file !== lastPerfect) : list;
  const clip = pool[Math.floor(Math.random() * pool.length)];
  lastPerfect = clip.file;
  clearTimers();
  S.phase = "cele";
  tv({ s: "video", g: S.sess ? S.sess.game : "", vid: { id: ++storyId, url: new URL(clip.file, PAGE_BASE).href, full: true } });
  render();
  later(clip.secs * 1000 + 1500, party);
}

function endGame() {
  const sess = S.sess;
  const p = player();
  ear.stop();
  clearTimers();
  S.phase = "done";
  S.session.gamesPlayed += 1;
  let starsNow = 0;
  if (sess.game !== "boss" && sess.game !== "revenge") {
    starsNow = starsFor(sess.right, sess.qt);
    p.stars[sess.game] = Math.max(p.stars[sess.game] || 0, starsNow);
  }
  const prog = testProgress(p.test, p.mastery);
  const stripeNow = p.test === "bluestripe" && prog.done >= prog.total && !p.stripes.bluestripe;
  if (stripeNow) p.stripes.bluestripe = true;
  save();

  // Story: a game won with at least one star returns its stripe piece; the Boss ends it.
  const story = p.story || (p.story = {});
  const pieces = story.pieces || (story.pieces = {});
  let storyScene = null;
  if (PIECES.includes(sess.game) && starsNow > 0 && !pieces[sess.game]) {
    pieces[sess.game] = true;
    storyScene = wonFor(sess.game, Object.keys(pieces).length);
  } else if (sess.game === "boss" && !story.finale) {
    story.finale = true;
    storyScene = FINALE;
  }
  save();
  const afterStory = () => {
    if (stripeNow) return celebrate("Blue Stripe earned!", showSummary);
    showSummary();
  };
  const afterCele = () => (storyScene ? playStory(storyScene, afterStory) : afterStory());
  const perfect = sess.game !== "boss" && sess.qt > 0 && sess.right === sess.qt;
  if (sess.game === "boss") celebrate("You beat Sensei Grumbles!", afterCele);
  else if (perfect) perfectParty(sess.game, `Perfect ${sess.right} of ${sess.qt}!`, afterCele);
  else afterCele();

  function showSummary() {
    S.screen = "summary";
    S.summary = { game: sess.game, title: sess.title, right: sess.right, qt: sess.qt, stars: starsNow, prog };
    S.sess = null;
    render();
    tv({
      s: "sum",
      g: sess.game,
      t: sess.game === "boss" ? "Boss beaten!" : `${sess.title} done!`,
      st: sess.game === "boss" ? `${p.coins} coins` : `${sess.right} of ${sess.qt} right`,
      stars: starsNow,
      prog: [prog.done, prog.total],
    });
  }
}

function goRevengeOrBoss() {
  if (S.session && S.session.misses.length > 0) startGame("revenge");
  else startGame("boss");
}

function finishSession() {
  S.session = null;
  S.screen = "games";
  render();
  tvGames();
}

// ---------- phone screens ----------

const main = () => document.querySelector("#main");

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

function beltDot(id) {
  const mix = mixById(id);
  if (mix) {
    const cols = mix.belts.map((x) => BELTS[beltIndex(x)].color).join(",");
    return `<span class="belt" style="background:linear-gradient(90deg,${cols})"></span>`;
  }
  const b = BELTS.find((x) => x.id === id);
  if (!b) return "";
  const stripe = b.stripe ? `<i style="background:${b.stripe}"></i>` : "";
  return `<span class="belt" style="background:${b.color}">${stripe}</span>`;
}

function tvGames() {
  const p = player();
  if (!p) return;
  const prog = testProgress(p.test, p.mastery);
  tvMenu(
    `${p.name}, pick a game!`,
    `${testInfo(p.test).name} test · ${prog.done}/${prog.total} words mastered`,
    GAMES.map((g, i) => ({ l: g.name, lock: !unlocked(p, i), soon: !g.built, stars: p.stars[g.id] || 0 }))
  );
}

function render() {
  const m = main();
  if (!m) return;
  document.body.dataset.screen = S.screen;
  document.querySelector("#modeVoice").classList.toggle("sel", store.mode === "voice");
  document.querySelector("#modeTap").classList.toggle("sel", store.mode === "tap");
  setLinkStatus(linkStatus);
  const p = player();

  if (S.screen === "connect") {
    m.innerHTML = `
      <h2>Connect to the TV</h2>
      <p>Open Karateach on the Roku. Type the code it shows.</p>
      <input id="codeIn" maxlength="6" autocomplete="off" autocapitalize="characters" value="${esc(store.code || "")}" placeholder="CODE">
      <button class="big go" data-act="connect">Connect</button>`;
    return;
  }

  if (S.screen === "players") {
    const list = store.players
      .map((x) => `<button class="big row" data-act="player" data-id="${x.id}">${beltDot(shownBelt(x))}<b>${esc(x.name)}</b><small>${x.coins} coins</small></button>`)
      .join("");
    m.innerHTML = `
      <h2>Who is playing?</h2>
      ${list || "<p>No players yet.</p>"}
      <button class="big" data-act="newPlayerScreen">+ New player</button>`;
    tvMenu("Who is playing?", "Pick a player on the phone", store.players.map((x) => ({ l: x.name, stars: 0 })));
    return;
  }

  if (S.screen === "newPlayer") {
    const belts = BELTS.slice(0, 5)
      .map((b) => `<option value="${b.id}" ${b.id === "green" ? "selected" : ""}>${b.name}</option>`)
      .join("");
    m.innerHTML = `
      <h2>New player</h2>
      <label for="nameIn">Name</label><input id="nameIn" maxlength="14" autocomplete="off">
      <label for="beltIn">Belt they have now</label><select id="beltIn">${belts}</select>
      <button class="big go" data-act="createPlayer">Let's go!</button>
      <button class="big" data-act="toPlayers">Back</button>`;
    return;
  }

  if (S.screen === "test") {
    const items = BELTS.map(
      (b) =>
        `<button class="big row ${b.id === p.test ? "sel" : ""}" data-act="test" data-id="${b.id}" ${b.playable ? "" : "disabled"}>${beltDot(b.id)}<b>${b.name}</b><small>${b.playable ? b.gup : "coming later"}</small></button>`
    ).join("");
    const mixes = MIXES.map(
      (x) =>
        `<button class="big row ${x.id === p.test ? "sel" : ""}" data-act="test" data-id="${x.id}">${beltDot(x.id)}<b>${x.name}</b><small>${x.gup}</small></button>`
    ).join("");
    m.innerHTML = `<h2>Which test?</h2>${items}<h3>Practice mix</h3>${mixes}`;
    tvMenu(
      "Which test?",
      "Pick on the phone",
      BELTS.map((b) => ({ l: `${b.name} (${b.gup})`, lock: !b.playable, stars: 0 })).concat(MIXES.map((x) => ({ l: x.name, lock: false, stars: 0 })))
    );
    return;
  }

  if (S.screen === "games") {
    if (!p) {
      S.screen = "players";
      return render();
    }
    const prog = testProgress(p.test, p.mastery);
    const items = GAMES.map((g, i) => {
      const open = unlocked(p, i);
      const stars = "★".repeat(p.stars[g.id] || 0) + "☆".repeat(3 - (p.stars[g.id] || 0));
      const note = !g.built ? "coming soon" : open ? stars : "🔒 win a star in the one before";
      return `<button class="big row" data-act="game" data-id="${g.id}" ${open ? "" : "disabled"}><b>${g.name}</b><small>${note}</small></button>`;
    }).join("");
    m.innerHTML = `
      <div class="who">${beltDot(shownBelt(p))}<b>${esc(p.name)}</b> · ${p.coins} coins
        <button class="link" data-act="toPlayers">switch</button></div>
      <button class="row testpick" data-act="toTest">Test: <b>${testInfo(p.test).name}</b> · ${prog.done}/${prog.total} mastered</button>
      ${items}
      <button class="big boss" data-act="bossNow">Revenge round + Boss</button>`;
    tvGames();
    return;
  }

  if (S.screen === "play") {
    const sess = S.sess;
    const q = S.q;
    if (!sess) {
      m.innerHTML = "";
      return;
    }
    const voice = store.mode === "voice";
    const top = sess.game === "boss" ? `Boss health ${"❤".repeat(Math.max(0, sess.hp))}` : q ? `Question ${sess.qn} of ${sess.qt}` : "";
    const quit = `<button class="link quit" data-act="quit">Quit game</button>`;
    if (S.phase === "intro") {
      m.innerHTML = `
        <div class="playtop"><b>${esc(sess.title)}</b></div>
        ${voice ? `<div class="bigicon">📺</div>` : `<div class="prompt howto">${esc(HOWTO[sess.game] || "")}</div>`}
        <button class="big go" data-act="startNow">Start now</button>
        ${quit}`;
      return;
    }
    if (S.phase === "ready") {
      m.innerHTML = `
        <div class="playtop"><b>${esc(sess.title)}</b></div>
        <div class="bigicon">📺</div>
        <div class="say">Get ready!</div>
        ${quit}`;
      return;
    }
    if (S.phase === "story") {
      m.innerHTML = `
        <div class="playtop"><b>${esc(sess.title)}</b></div>
        <div class="bigicon">📺</div>
        ${voice ? "" : `<div class="prompt howto">${esc(S.story ? S.story.scene.cap || S.story.scene.text : "")}</div>`}
        <button class="big go" data-act="skipStory">Skip</button>
        ${quit}`;
      return;
    }
    if (!q) {
      m.innerHTML = "";
      return;
    }
    // Voice mode: he is watching the TV, so the phone shows only the mic.
    if (voice) {
      const icon = S.phase === "ask" ? "🎤" : S.phase === "reveal" ? "🔊" : S.ev && S.ev.k === "miss" ? "😮" : "⭐";
      m.innerHTML = `
        <div class="playtop"><b>${esc(sess.title)}</b><span>${top}</span></div>
        ${S.phase === "ask" ? `<div id="mic" class="huge ${S.listening ? "on" : ""}">${icon}</div><div id="heard"></div>` : `<div class="bigicon">${icon}</div><div id="heard"></div>`}
        ${quit}`;
      showHeard();
      return;
    }
    let body = "";
    if (S.phase === "ask") {
      const dir = q.lab === "dir" && q.choices.length === 4;
      body = `<div class="tiles n${q.choices.length}${dir ? " compass" : ""}">${q.choices
        .map((c, i) => `<button class="tile c${i} t${i}${c === MATCHED ? " done" : ""}" data-act="tap" data-i="${i}"><em>${choiceLabel(q, i)}</em>${esc(c)}</button>`)
        .join("")}</div>`;
    } else if (S.phase === "reveal") {
      const t = termById(q.termId);
      const word = t.kind === "fact" ? t.a : q.speak.lang === "en" ? t.en : t[q.speak.lang];
      const en = t.kind === "fact" ? "" : ` = ${t.en}`;
      body = `<div class="answer">${esc(word)}${esc(en)}</div><div class="say">Listen!</div>`;
    } else if (S.phase === "result") {
      body = `<div class="say">${S.ev && S.ev.k === "miss" ? "Oops!" : "Yes!"}</div>`;
    } else if (S.phase === "cele") {
      body = `<div class="say">Woo hoo!</div>`;
    }
    m.innerHTML = `
      <div class="playtop"><b>${esc(sess.title)}</b><span>${top}</span></div>
      <div class="prompt">${esc(q.prompt)}<small>${esc(q.sub)}</small></div>
      ${body}
      ${quit}`;
    return;
  }

  if (S.screen === "summary") {
    const s = S.summary;
    const starLine = s.game === "boss" || s.game === "revenge" ? "" : `<div class="stars">${"★".repeat(s.stars)}${"☆".repeat(3 - s.stars)}</div>`;
    const sessionDone = s.game === "boss";
    m.innerHTML = `
      <h2>${esc(s.title)}${sessionDone ? " beaten!" : " done!"}</h2>
      ${s.qt ? `<p class="center">${s.right} of ${s.qt} right</p>` : ""}
      ${starLine}
      <p class="center">${p.coins} coins · ${s.prog.done}/${s.prog.total} words mastered</p>
      ${
        sessionDone
          ? `<button class="big go" data-act="finish">Done</button>`
          : s.game === "revenge"
          ? `<button class="big go" data-act="boss">Fight the Boss!</button>`
          : `<button class="big" data-act="another">Play another game</button>
             <button class="big go" data-act="toBoss">${S.session && S.session.misses.length ? "Revenge round, then Boss" : "Fight the Boss!"}</button>`
      }`;
    return;
  }

  if (S.screen === "words") {
    m.innerHTML = wordsScreen();
    return;
  }

  if (S.screen === "settings") {
    m.innerHTML = `
      <h2>Grown-up settings</h2>
      <label>Speed</label>
      <div class="speeds">${Object.entries(SPEEDS)
        .map(([id, sp]) => `<button class="big ${speed() === sp ? "sel" : ""}" data-act="speed" data-id="${id}">${sp.label}<small>${sp.answer / 1000}s to answer</small></button>`)
        .join("")}</div>
      <label class="check"><input type="checkbox" id="unlockAll" ${store.unlockAll ? "checked" : ""}> Unlock every built game</label>
      <label class="check"><input type="checkbox" id="musicOn" ${store.music !== false ? "checked" : ""}> Music on the TV</label>
      <label class="check"><input type="checkbox" id="oldArt" ${store.oldArt ? "checked" : ""}> Use the old game art (backup)</label>
      <label>Voice plays on</label>
      <div class="speeds two">${[["tv", "📺 TV"], ["phone", "📱 Phone"]]
        .map(([id, l]) => `<button class="big ${(store.soundOn || "tv") === id ? "sel" : ""}" data-act="soundOn" data-id="${id}">${l}</button>`)
        .join("")}</div>
      <button class="big" data-act="testSound">🔊 Test sound on the phone</button>
      <p class="hint" id="soundReport"></p>
      <button class="big" data-act="words">📋 Words and scores</button>
      <button class="big" data-act="toConnect">Change TV code</button>
      <button class="big" data-act="deletePlayer">Delete ${p ? esc(p.name) : "player"}</button>
      <p class="hint">Hold the Karateach logo during a question or a miss to mark the answer right.</p>
      <button class="big go" data-act="closeSettings">Close</button>`;
    return;
  }
}

// Grown-up word list: every word of a test, with how often each way of asking it
// was answered right and wrong. Phone only.
function wordsScreen() {
  const p = player();
  const belt = S.wordsBelt || (p && p.test) || "bluestripe";
  const tabs = [...BELTS.filter((b) => b.playable), ...MIXES]
    .map((b) => `<button class="chip ${b.id === belt ? "sel" : ""}" data-act="wordsBelt" data-id="${b.id}">${b.name}</button>`)
    .join("");
  const { main, review } = poolsFor(belt);
  const mastery = (p && p.mastery) || {};
  const rows = main
    .map((term) => {
      const m = mastery[term.id] || { right: 0, wrong: 0, last: null, ways: {} };
      const mastered = isMastered(term, mastery[term.id]);
      const need = new Set(waysToMaster(term));
      const name =
        term.kind === "fact"
          ? `<div><b>${esc(term.q)}</b><small>${esc(term.a)}</small></div>`
          : `<div><b>${esc(term.en)}</b><small>${[term.ko && `🇰🇷 ${esc(term.ko)}`, term.ja && `🇯🇵 ${esc(term.ja)}`].filter(Boolean).join(" · ")}</small></div>`;
      const ways = allWays(term)
        .map((w) => {
          const r = (m.ways || {})[w.key];
          const cls = !r ? "none" : r.wrong > r.right ? "bad" : r.right > 0 ? "good" : "none";
          const star = need.has(w.key) ? "•" : "";
          return `<span class="way ${cls}">${star}${WAY_NAMES[w.key]} <i>${r ? `✓${r.right} ✗${r.wrong}` : "not yet"}</i></span>`;
        })
        .join("");
      return `<div class="word ${mastered ? "done" : ""}">
        <div class="wtop">${name}<span class="tally">${mastered ? "⭐ " : ""}✓${m.right} ✗${m.wrong}</span></div>
        <div class="ways">${ways}</div></div>`;
    })
    .join("");
  const prog = testProgress(belt, mastery);
  return `
    <h2>Words and scores</h2>
    <div class="chips">${tabs}</div>
    <p class="center">${p ? esc(p.name) + " · " : ""}${prog.done}/${prog.total} mastered</p>
    <p class="hint">${mixById(belt) ? `This mix asks only the ${main.length} words from ${testInfo(belt).gup.replace(" words", "")}, with no Blue Stripe words.` : "These are the new words for this test."} A word is mastered (⭐) once every way marked • has been answered right and the latest answer was right. Each line under a word is one way of asking it; the game asks the least practised way first, and a missed word comes back asked the same way. ${review.length ? `About 1 in 4 questions also reviews the ${review.length} words from earlier belts.` : ""}</p>
    ${rows}
    <button class="big go" data-act="closeWords">Back</button>`;
}

// Settings checkboxes, kept before the settings screen redraws.
function keepChecks() {
  const u = document.querySelector("#unlockAll");
  const mu = document.querySelector("#musicOn");
  if (u) store.unlockAll = u.checked;
  if (mu) store.music = mu.checked;
  const oa = document.querySelector("#oldArt");
  if (oa) store.oldArt = oa.checked;
}

// Plays the same word three ways and reports what the phone did, to find why there is no sound.
async function testSound() {
  const out = document.querySelector("#soundReport");
  const show = (t) => {
    if (out) out.textContent = t;
  };
  show("Playing… listen for three words: Hana (clip), Hana (backup clip), then Hello (phone voice).");
  show(await soundCheck("audio/ko/yellow-one.mp3"));
}

let toastTimer;
function toast(text) {
  const el = document.querySelector("#toast");
  el.textContent = text;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 1500);
}

function stopPlay() {
  S.story = null;
  ear.stop();
  hush();
  clearTimers();
  S.sess = null;
  S.q = null;
  S.phase = null;
}

function onAct(act, el) {
  const p = player();
  switch (act) {
    case "connect": {
      const code = document.querySelector("#codeIn").value.trim().toUpperCase();
      if (!/^[A-Z0-9]{4,6}$/.test(code)) return toast("Type the 4 letter code");
      store.code = code;
      link.setCode(code);
      save();
      S.screen = player() ? "games" : "players";
      syncPlayers();
      return render();
    }
    case "player":
      store.current = el.dataset.id;
      save();
      S.session = null;
      S.screen = "games";
      return render();
    case "newPlayerScreen":
      S.screen = "newPlayer";
      return render();
    case "toPlayers":
      stopPlay();
      S.screen = "players";
      return render();
    case "createPlayer": {
      const name = document.querySelector("#nameIn").value;
      if (!name.trim()) return toast("Type a name");
      const key = playerKey(name);
      const mine = store.players.find((x) => playerKey(x.name) === key);
      const saved = cloudPlayers.find((x) => playerKey(x.name) === key);
      if (mine) {
        store.current = mine.id;
        writeStore();
        toast(`Welcome back, ${mine.name}!`);
      } else if (saved) {
        mergePlayers(store.players, [saved]);
        store.current = store.players.find((x) => playerKey(x.name) === key).id;
        writeStore();
        toast(`Found ${saved.name}'s saved progress!`);
      } else newPlayer(name, document.querySelector("#beltIn").value);
      S.session = null;
      S.screen = "games";
      return render();
    }
    case "toTest":
      S.screen = "test";
      return render();
    case "test":
      p.test = el.dataset.id;
      save();
      S.session = null;
      S.screen = "games";
      return render();
    case "game":
      return startGame(el.dataset.id);
    case "bossNow":
      if (!S.session) startSession();
      return goRevengeOrBoss();
    case "tap":
      return tap(Number(el.dataset.i));
    case "another":
      S.screen = "games";
      return render();
    case "toBoss":
      return goRevengeOrBoss();
    case "boss":
      return startGame("boss");
    case "finish":
      return finishSession();
    case "skipStory":
      return finishStory();
    case "startNow":
      if (S.phase === "intro") {
        hush();
        nextQuestion();
      }
      return;
    case "quit":
      stopPlay();
      S.screen = "games";
      return render();
    case "toConnect":
      S.screen = "connect";
      return render();
    case "deletePlayer":
      if (!p || !confirm(`Delete ${p.name}?`)) return;
      store.players = store.players.filter((x) => x.id !== p.id);
      deleteSaved(store.code, p.name);
      store.current = null;
      save();
      S.screen = "players";
      return render();
    case "speed":
      keepChecks();
      store.speed = el.dataset.id;
      save();
      return render();
    case "soundOn":
      keepChecks();
      store.soundOn = el.dataset.id;
      save();
      applySoundOut();
      return render();
    case "testSound":
      return testSound();
    case "words":
      keepChecks();
      S.wordsBelt = null;
      S.screen = "words";
      return render();
    case "wordsBelt":
      S.wordsBelt = el.dataset.id;
      return render();
    case "closeWords":
      S.screen = "settings";
      return render();
    case "closeSettings":
      store.unlockAll = document.querySelector("#unlockAll").checked;
      store.music = document.querySelector("#musicOn").checked;
      store.oldArt = document.querySelector("#oldArt").checked;
      save();
      S.screen = player() ? "games" : "players";
      return render();
  }
}

function setMode(mode) {
  if (store.mode === mode) return;
  if (mode === "voice" && !canListen) return toast("This browser has no speech");
  store.mode = mode;
  save();
  if (S.screen === "play" && S.phase === "ask") {
    if (mode === "tap" && S.q.kind === "say") return toFallback();
    listen();
  } else if (mode === "tap") ear.stop();
  render();
}

// Keeps the phone screen on while playing.
let wakeLock = null;
async function keepAwake() {
  try {
    if ("wakeLock" in navigator && (!wakeLock || wakeLock.released)) wakeLock = await navigator.wakeLock.request("screen");
  } catch {}
}

export function boot() {
  applySoundOut();
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") keepAwake();
  });
  // Sound can only start after a touch, so every touch keeps the audio unlocked.
  document.addEventListener("pointerdown", unlockAudio, true);
  document.addEventListener("touchend", unlockAudio, true);
  document.addEventListener("click", (e) => {
    keepAwake();
    unlockAudio();
    const el = e.target.closest("[data-act]");
    if (el && !el.disabled) onAct(el.dataset.act, el);
  });
  document.querySelector("#modeVoice").addEventListener("click", () => setMode("voice"));
  document.querySelector("#modeTap").addEventListener("click", () => setMode("tap"));
  document.querySelector("#gear").addEventListener("click", () => {
    if (S.screen === "play") return;
    S.screen = "settings";
    render();
  });
  // Long hold on the logo: grown-up override.
  const logo = document.querySelector("#logo");
  let hold;
  const startHold = (e) => {
    e.preventDefault();
    hold = setTimeout(() => override(), 1200);
  };
  const endHold = () => clearTimeout(hold);
  logo.addEventListener("touchstart", startHold, { passive: false });
  logo.addEventListener("mousedown", startHold);
  ["touchend", "touchcancel", "mouseup", "mouseleave"].forEach((ev) => logo.addEventListener(ev, endHold));
  logo.addEventListener("contextmenu", (e) => e.preventDefault());
  render();
}

// Exposed for local testing in a desktop browser.
if (typeof window !== "undefined") window.karateach = { S, store, override, tap, poolsFor };
