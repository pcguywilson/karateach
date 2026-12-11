import test from "node:test";
import assert from "node:assert/strict";
import { TERMS, BELTS } from "../js/terms.js";
import { Picker, makeQuestion, poolsFor, sayFallback, starsFor, testProgress, waysToMaster } from "../js/engine.js";
import { matchesAnswer, parsePick } from "../js/voice.js";

function seeded(seed = 1) {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
}

test("term ids are unique and every term has a foreign word", () => {
  const ids = new Set();
  for (const term of TERMS) {
    assert.ok(!ids.has(term.id), term.id);
    ids.add(term.id);
    if (term.kind === "term") assert.ok(term.ko || term.ja, term.id);
    assert.ok(BELTS.some((b) => b.id === term.belt), term.belt);
  }
});

test("Blue Stripe has 13 terms and review covers the three lower belts", () => {
  const { main, review } = poolsFor("bluestripe");
  assert.equal(main.length, 13);
  assert.deepEqual([...new Set(review.map((x) => x.belt))].sort(), ["green", "orange", "yellow"]);
});

test("mix is about 75% main", () => {
  const picker = new Picker("bluestripe", { rng: seeded(7) });
  let main = 0;
  const N = 2000;
  for (let i = 0; i < N; i++) if (picker.next().belt === "bluestripe") main++;
  assert.ok(main / N > 0.7 && main / N < 0.8, String(main / N));
});

test("main terms do not repeat until all have been seen", () => {
  const picker = new Picker("bluestripe", { rng: seeded(3) });
  picker.pools.review = [];
  const seen = [];
  for (let i = 0; i < 13; i++) seen.push(picker.next().id);
  assert.equal(new Set(seen).size, 13);
});

test("a missed term comes back 2 or 3 questions later", () => {
  const picker = new Picker("bluestripe", { rng: seeded(5) });
  const first = picker.next();
  picker.missed(first);
  const later = [picker.next().id, picker.next().id, picker.next().id];
  assert.ok(later.slice(1).includes(first.id) || later[0] === first.id, later.join(","));
});

test("questions have the right answer among the choices, no duplicates", () => {
  const rng = seeded(11);
  for (const term of TERMS) {
    for (const layout of ["pick4", "pick2", "say"]) {
      const q = makeQuestion(term, layout, rng);
      if (layout === "say") {
        assert.equal(q.kind, "say");
        assert.ok(q.accept.length > 0);
        const fb = sayFallback(q, rng);
        assert.equal(fb.choices.length, 4);
        assert.equal(fb.choices[fb.correct], q.answer);
        continue;
      }
      assert.equal(q.choices.length, layout === "pick4" ? 4 : 2, term.id);
      assert.equal(new Set(q.choices).size, q.choices.length, term.id);
      assert.equal(q.choices[q.correct], q.answer);
    }
  }
});

test("speech matching", () => {
  assert.equal(matchesAnswer("low block", ["Low Block"]), true);
  assert.equal(matchesAnswer("it's a low block", ["Low Block"]), true);
  assert.equal(matchesAnswer("low section", ["Low Block"]), false);
  assert.equal(matchesAnswer("inward block", ["Inner Block", "inner"]), false);
  assert.equal(matchesAnswer("inner block", ["Inward Block", "inward"]), false);
  assert.equal(matchesAnswer("roundhouse kick", ["Roundhouse Kick"]), true);
  assert.equal(matchesAnswer("round house kick", ["Roundhouse Kick", "round house kick"]), true);
  assert.equal(matchesAnswer("7", ["Seven"]), true);
  assert.equal(matchesAnswer("sitting cross legged", ["Sitting Cross-Legged"]), true);
  assert.equal(matchesAnswer("wrist reversal throw", ["Wrist Reversal Throw"]), true);
  assert.equal(matchesAnswer("", ["Low Block"]), false);
});

test("voice picks", () => {
  assert.equal(parsePick("one", 4), 0);
  assert.equal(parsePick("North", 4), 0);
  assert.equal(parsePick("west", 4), 1);
  assert.equal(parsePick("East", 4), 2);
  assert.equal(parsePick("4", 4), 3);
  assert.equal(parsePick("south", 4), 3);
  assert.equal(parsePick("left", 2), 0);
  assert.equal(parsePick("right", 2), 1);
  assert.equal(parsePick("one no two", 2), 1);
  assert.equal(parsePick("banana", 2), -1);
});

test("stars and stripe progress", () => {
  assert.equal(starsFor(7, 7), 3);
  assert.equal(starsFor(5, 7), 2);
  assert.equal(starsFor(3, 7), 1);
  assert.equal(starsFor(1, 7), 0);
  // Two right answers the same way is not enough: every way must be right once.
  const mastery = {};
  for (const term of poolsFor("bluestripe").main) mastery[term.id] = { right: 2, last: true, ways: { "ko>en": { right: 2, wrong: 0 } } };
  const someWays = testProgress("bluestripe", mastery).done;
  assert.ok(someWays < 13);
  for (const term of poolsFor("bluestripe").main) {
    const ways = {};
    for (const k of waysToMaster(term)) ways[k] = { right: 1, wrong: 0 };
    mastery[term.id] = { right: 4, last: true, ways };
  }
  assert.deepEqual(testProgress("bluestripe", mastery), { done: 13, total: 13 });
  const t = poolsFor("bluestripe").main.find((x) => x.kind === "term");
  mastery[t.id].last = false;
  assert.equal(testProgress("bluestripe", mastery).done, 12);
});

test("a missed word comes back asked the same way", () => {
  const rng = seeded(5);
  const term = TERMS.find((x) => x.kind === "term" && x.ko && x.ja);
  for (const way of ["ko>en", "en>ko", "ja>en", "en>ja"]) {
    assert.equal(makeQuestion(term, "pick4", rng, {}, way).way, way);
  }
  assert.equal(makeQuestion(term, "say", rng, {}, "en>ja").way, "say-ja");
  assert.equal(makeQuestion(term, "pick4", rng, {}, "say-ko").way, "ko>en");
  const picker = new Picker("bluestripe", { rng });
  picker.newGame();
  const first = picker.next();
  picker.missed(first, "en>ko");
  let back = null;
  for (let i = 0; i < 4 && !back; i++) {
    const t = picker.next();
    if (t.id === first.id && picker.forcedWay) back = picker.forcedWay;
  }
  assert.equal(back, "en>ko");
});

test("a small match board still shows four answers, and only its own words are asked", async () => {
  const { makeMatchBoard, nextMatchQuestion } = await import("../js/engine.js");
  const terms = TERMS.filter((x) => x.kind === "term").slice(0, 2);
  const board = makeMatchBoard(terms, seeded(3));
  assert.equal(board.items.length, 2);
  assert.equal(new Set(board.english).size, 4);
  let asked = 0;
  for (let q = nextMatchQuestion(board); q; q = nextMatchQuestion(board)) {
    asked++;
    assert.equal(q.choices.length, 4);
    assert.equal(q.choices[q.correct], q.answer);
    board.matched.push(q.answer);
  }
  assert.equal(asked, 2);
});

test("match board: four different words, each matched once, matched spots get new wrong answers", async () => {
  const { makeMatchBoard, nextMatchQuestion, MATCHED } = await import("../js/engine.js");
  const rng = seeded(7);
  const board = makeMatchBoard(TERMS, rng);
  assert.equal(board.items.length, 4);
  assert.equal(new Set(board.english).size, 4);
  const seenIds = new Set();
  for (let i = 0; i < 4; i++) {
    const q = nextMatchQuestion(board);
    assert.ok(q);
    assert.equal(q.choices[q.correct], q.answer);
    assert.equal(q.choices.filter((c) => c === MATCHED).length, 0);
    assert.equal(new Set(q.choices).size, 4);
    assert.equal(q.choices.indexOf(q.answer), q.correct);
    seenIds.add(q.termId);
    board.matched.push(q.answer);
  }
  assert.equal(seenIds.size, 4);
  assert.equal(nextMatchQuestion(board), null);
});

test("saying the word on a tile picks it, even through English hearing", async () => {
  const { matchChoice } = await import("../js/voice.js");
  assert.equal(matchChoice(["cup"], ["Dan", "Gup", "Kyu", "Kata"]), 1);
  assert.equal(matchChoice(["gup"], ["Dan", "Gup"]), 1);
  assert.equal(matchChoice(["hanna"], ["Hana", "Dool", "Set", "Net"]), 0);
  assert.equal(matchChoice(["kima sogi"], ["Chongul Sogi", "Kima Sogi", "Fugul Sogi", "Chunbi"]), 1);
  assert.equal(matchChoice(["mawashi gary"], ["Mae Geri", "Yoko Geri", "Ushiro Geri", "Mawashi Geri"]), 3);
  assert.equal(matchChoice(["low block"], ["Low Block", "Rising Block", "Inner Block", "Inward Block"]), 0);
  assert.equal(matchChoice(["banana"], ["Dan", "Gup", "Kyu", "Kata"]), -1);
  assert.equal(matchChoice(["hello there"], ["Low Block", "Rising Block"]), -1);
});

test("a missed word comes back at most twice a game", () => {
  const picker = new Picker("bluestripe", { rng: seeded(11) });
  const term = picker.next();
  let returns = 0;
  for (let i = 0; i < 40; i++) {
    const t = picker.next();
    if (t.id === term.id && picker.returned[term.id] > returns) returns = picker.returned[term.id];
    if (t.id === term.id || i === 0) picker.missed(term);
  }
  assert.ok((picker.returned[term.id] || 0) <= 2);
  picker.newGame();
  picker.missed(term);
  assert.equal(picker.returned[term.id], 1);
});

test("each way gets asked: least practised way first", () => {
  const term = TERMS.find((x) => x.kind === "term" && x.ko && x.ja);
  const ways = {};
  const seen = new Set();
  const rng = seeded(4);
  for (let i = 0; i < 4; i++) {
    const q = makeQuestion(term, "pick4", rng, ways);
    seen.add(q.way);
    const w = ways[q.way] || (ways[q.way] = { right: 0, wrong: 0 });
    w.right += 1;
  }
  assert.deepEqual([...seen].sort(), ["en>ja", "en>ko", "ja>en", "ko>en"]);
  const say = makeQuestion(term, "say", rng, ways);
  assert.ok(say.way.startsWith("say-"));
  const fb = sayFallback(say, rng);
  assert.equal(fb.way, `${say.lang}>en`);
});

test("old stripes mix asks only yellow, orange and green words", async () => {
  const { setDistractorBelts } = await import("../js/engine.js");
  const { main, review } = poolsFor("oldstripes");
  assert.equal(review.length, 0);
  assert.ok(main.length > 0);
  for (const t of main) assert.ok(["yellow", "orange", "green"].includes(t.belt), t.id);
  const want = TERMS.filter((t) => ["yellow", "orange", "green"].includes(t.belt)).length;
  assert.equal(main.length, want);
  const pk = new Picker("oldstripes", { rng: seeded(3) });
  setDistractorBelts(["yellow", "orange", "green"]);
  const allowed = new Set(TERMS.filter((t) => ["yellow", "orange", "green"].includes(t.belt)).flatMap((t) => [t.en, t.ko, t.ja, t.a]).filter(Boolean));
  for (let i = 0; i < 200; i++) {
    const term = pk.next();
    assert.notEqual(term.belt, "bluestripe");
    const q = makeQuestion(term, "pick", seeded(i + 1));
    for (const c of q.choices || []) {
      const label = typeof c === "string" ? c : c.l || c.text || c.label;
      if (label && term.kind === "term") assert.ok(allowed.has(label), `choice ${label} for ${term.id}`);
    }
  }
  setDistractorBelts(null);
  assert.equal(testProgress("oldstripes", {}).total, want);
});
