// Question engine. Pure: no DOM, no storage. The phone and the tests share it.

import { BELTS, TERMS, beltIndex, LANG_NAME } from "./terms.js";

export const MAIN_SHARE = 0.75;

export function shuffle(list, rng = Math.random) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function termById(id) {
  return TERMS.find((x) => x.id === id) || null;
}

export function poolsFor(testId) {
  const idx = beltIndex(testId);
  if (idx < 0) throw new Error(`unknown test ${testId}`);
  const main = TERMS.filter((x) => x.belt === testId);
  const lower = new Set(BELTS.slice(0, idx).map((b) => b.id));
  const review = TERMS.filter((x) => lower.has(x.belt));
  return { main, review };
}

// Picks which term comes next.
// - main pool is about 75% of questions, review about 25%
// - a term does not repeat until the rest of its pool has been seen
// - a missed term comes back 2 or 3 questions later, at most MAX_RETURNS times a game
// - terms in missWeights appear an extra time per deck
export const MAX_RETURNS = 2;

export class Picker {
  constructor(testId, { rng = Math.random, missWeights = {} } = {}) {
    this.rng = rng;
    this.missWeights = missWeights;
    const pools = poolsFor(testId);
    this.pools = pools;
    this.decks = { main: [], review: [] };
    this.returning = [];
    this.returned = {};
    this.recent = [];
  }

  // A new game: missed words may come back again.
  newGame() {
    this.returning = [];
    this.returned = {};
  }

  refill(which) {
    const base = this.pools[which];
    const extra = base.filter((x) => (this.missWeights[x.id] || 0) > 0);
    this.decks[which] = shuffle(base.concat(extra), this.rng);
  }

  draw(which) {
    for (let tries = 0; tries < 3; tries++) {
      if (this.decks[which].length === 0) this.refill(which);
      const term = this.decks[which].pop();
      if (!this.recent.includes(term.id) || this.pools[which].length <= 3) return term;
      this.decks[which].unshift(term);
    }
    return this.decks[which].pop();
  }

  next() {
    for (const r of this.returning) r.due -= 1;
    const dueIdx = this.returning.findIndex((r) => r.due <= 0);
    let term;
    if (dueIdx >= 0) {
      term = termById(this.returning[dueIdx].id);
      this.returning.splice(dueIdx, 1);
    } else {
      const useReview = this.pools.review.length > 0 && (this.pools.main.length === 0 || this.rng() >= MAIN_SHARE);
      term = this.draw(useReview ? "review" : "main");
    }
    this.recent.push(term.id);
    if (this.recent.length > 3) this.recent.shift();
    return term;
  }

  missed(term) {
    if (this.returning.some((r) => r.id === term.id)) return;
    if ((this.returned[term.id] || 0) >= MAX_RETURNS) return;
    this.returned[term.id] = (this.returned[term.id] || 0) + 1;
    this.returning.push({ id: term.id, due: 2 + Math.floor(this.rng() * 2) });
  }
}

export function langsOf(term) {
  const langs = [];
  if (term.ko) langs.push("ko");
  if (term.ja) langs.push("ja");
  return langs;
}

function pickOne(list, rng) {
  return list[Math.floor(rng() * list.length)];
}

function distractTerms(term, lang, count, rng) {
  // Same language, different meaning, different spelling. Prefer the same category.
  const others = TERMS.filter(
    (x) => x.kind === "term" && x.id !== term.id && x.en !== term.en && (lang === "en" || x[lang])
  );
  const label = (x) => (lang === "en" ? x.en : x[lang]);
  const mine = lang === "en" ? term.en : term[lang];
  const ok = others.filter((x) => label(x) !== mine);
  const sameCat = shuffle(ok.filter((x) => x.cat === term.cat), rng);
  const sameBelt = shuffle(ok.filter((x) => x.cat !== term.cat && x.belt === term.belt), rng);
  const rest = shuffle(ok.filter((x) => x.cat !== term.cat && x.belt !== term.belt), rng);
  const out = [];
  const seen = new Set([mine]);
  for (const x of sameCat.concat(sameBelt, rest)) {
    const l = label(x);
    if (seen.has(l)) continue;
    seen.add(l);
    out.push(l);
    if (out.length === count) break;
  }
  return out;
}

// layout: "pick4", "pick2" or "say".
// Returns { termId, kind, prompt, sub, lang, answer, accept, choices, correct, speak }
export function makeQuestion(term, layout, rng = Math.random, ways = {}) {
  const n = layout === "pick4" ? 4 : 2;
  if (term.kind === "fact") {
    const base = {
      termId: term.id,
      way: "fact",
      prompt: term.q,
      lang: "en",
      answer: term.a,
      accept: [term.a, ...term.accept],
      speak: { text: term.a, lang: "en" },
    };
    if (layout === "say") return { ...base, kind: "say", sub: "Say the answer!", choices: [], correct: -1 };
    const wrong = shuffle(term.wrong, rng).slice(0, n - 1);
    const choices = shuffle([term.a, ...wrong], rng);
    return { ...base, kind: "pick", sub: "Pick the answer", choices, correct: choices.indexOf(term.a) };
  }

  const way = pickWay(term, layout, ways, rng);
  const lang = way.lang;
  const foreign = term[lang];
  const speak = { text: foreign, lang, en: term.en };
  if (way.dir === "say") {
    return {
      termId: term.id,
      way: way.key,
      kind: "say",
      prompt: foreign,
      sub: `${LANG_NAME[lang]}. What does it mean? Say it!`,
      lang,
      answer: term.en,
      accept: [term.en, ...term.accept],
      choices: [],
      correct: -1,
      speak,
    };
  }
  if (way.dir === "toForeign") {
    // English shown, pick the Korean or Japanese.
    const wrong = distractTerms(term, lang, n - 1, rng);
    const choices = shuffle([foreign, ...wrong], rng);
    return {
      termId: term.id,
      way: way.key,
      kind: "pick",
      prompt: term.en,
      sub: `Which one is ${LANG_NAME[lang]}?`,
      lang,
      answer: foreign,
      accept: [],
      choices,
      correct: choices.indexOf(foreign),
      speak,
    };
  }
  const wrong = distractTerms(term, "en", n - 1, rng);
  const choices = shuffle([term.en, ...wrong], rng);
  return {
    termId: term.id,
    way: way.key,
    kind: "pick",
    prompt: foreign,
    sub: `${LANG_NAME[lang]}. What does it mean?`,
    lang,
    answer: term.en,
    accept: [],
    choices,
    correct: choices.indexOf(term.en),
    speak,
  };
}

// The ways a word can be asked. Each one is tracked on its own, so a word gets
// asked every way: Korean to English, English to Korean, the same for Japanese,
// and saying the meaning out loud.
export const WAY_NAMES = {
  "ko>en": "Korean → English",
  "en>ko": "English → Korean",
  "ja>en": "Japanese → English",
  "en>ja": "English → Japanese",
  "say-ko": "Say it (Korean)",
  "say-ja": "Say it (Japanese)",
  fact: "Question",
};

export function waysFor(term, layout = "pick4") {
  if (term.kind === "fact") return [{ key: "fact", dir: "fact", lang: "en" }];
  const out = [];
  for (const lang of langsOf(term)) {
    if (layout === "say") out.push({ key: `say-${lang}`, dir: "say", lang });
    else {
      out.push({ key: `${lang}>en`, dir: "toEn", lang });
      out.push({ key: `en>${lang}`, dir: "toForeign", lang });
    }
  }
  return out;
}

// All the ways a word can be asked in any game, for the word list.
export function allWays(term) {
  return term.kind === "fact" ? waysFor(term) : waysFor(term, "pick4").concat(waysFor(term, "say"));
}

// The least practised way first: a way never asked comes before one he missed,
// and a missed way comes before one he already knows.
// ways: the word's record, { "ko>en": { right, wrong }, ... }.
export function pickWay(term, layout, ways = {}, rng = Math.random) {
  const options = waysFor(term, layout);
  const score = (w) => {
    const r = ways[w.key] || { right: 0, wrong: 0 };
    return r.right + r.wrong * 0.6 + rng() * 0.5;
  };
  let best = options[0];
  let bestScore = Infinity;
  for (const w of options) {
    const sc = score(w);
    if (sc < bestScore) {
      best = w;
      bestScore = sc;
    }
  }
  return best;
}

// Say It fallback: two English tiles, the right one and one other.
export function sayFallback(question, rng = Math.random) {
  const term = termById(question.termId);
  // Four choices, so tapping is never a coin flip.
  let wrong;
  if (term.kind === "fact") wrong = shuffle(term.wrong, rng).slice(0, 3);
  else wrong = distractTerms(term, "en", 3, rng);
  const choices = shuffle([question.answer, ...wrong], rng);
  const way = term.kind === "fact" ? "fact" : `${question.lang}>en`;
  return { ...question, way, kind: "pick", sub: "Pick the answer", choices, correct: choices.indexOf(question.answer) };
}

export function starsFor(right, total) {
  if (total <= 0) return 0;
  if (right >= total) return 3;
  if (right >= Math.ceil(total * 0.7)) return 2;
  if (right >= Math.ceil(total * 0.4)) return 1;
  return 0;
}

// Stripe is earned when every term of the test has been answered right at least twice
// and the latest answer to each was right.
export function testProgress(testId, mastery) {
  const { main } = poolsFor(testId);
  let done = 0;
  for (const term of main) {
    const m = mastery[term.id];
    if (m && m.right >= 2 && m.last === true) done++;
  }
  return { done, total: main.length };
}

// Match It (Ninja Stars): a board of up to four words, each shown in Korean or
// Japanese one at a time, matched to its English meaning on the board.
export function makeMatchBoard(terms, rng = Math.random) {
  const seen = new Set();
  const items = [];
  for (const term of terms) {
    if (term.kind !== "term" || seen.has(term.en)) continue;
    seen.add(term.en);
    items.push({ term, lang: pickOne(langsOf(term), rng) });
    if (items.length === 4) break;
  }
  return { items, english: shuffle(items.map((x) => x.term.en), rng), matched: [], decoys: {}, queue: shuffle(items.slice(), rng), rng };
}

// A matched word's spot gets a new wrong answer, so the last word on the board is
// never a free win: there are always real choices left.
function decoyFor(board, en) {
  if (board.decoys[en]) return board.decoys[en];
  const item = board.items.find((x) => x.term.en === en);
  const taken = new Set([...board.english, ...Object.values(board.decoys)]);
  const pick = distractTerms(item.term, "en", 12, board.rng || Math.random).find((w) => !taken.has(w));
  board.decoys[en] = pick || MATCHED;
  return board.decoys[en];
}

export const MATCHED = "Matched!";

// The next question on a board, or null when every word is matched.
export function nextMatchQuestion(board) {
  const item = board.queue.shift();
  if (!item) return null;
  const { term, lang } = item;
  const foreign = term[lang];
  const choices = board.english.map((en) => (board.matched.includes(en) ? decoyFor(board, en) : en));
  return {
    termId: term.id,
    kind: "pick",
    prompt: foreign,
    way: `${lang}>en`,
    sub: `${LANG_NAME[lang]}. Throw a star at its meaning!`,
    lang,
    answer: term.en,
    accept: [],
    choices,
    correct: board.english.indexOf(term.en),
    speak: { text: foreign, lang, en: term.en },
  };
}
