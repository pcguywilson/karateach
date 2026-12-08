// The mic keeps working when one listening session is stopped and another started
// at once (as when a missed spoken word turns into a multiple-choice question).
import test from "node:test";
import assert from "node:assert/strict";

// A pretend browser recogniser: one runs at a time. Starting a new one cuts off the
// one still running, and a session that is stopped or cut off ends a moment later.
let active = null;
class FakeRec {
  start() {
    if (active && active !== this) active.cut();
    active = this;
    this.live = true;
    setTimeout(() => this.live && this.onstart && this.onstart(), 5);
  }
  cut() {
    if (!this.live) return;
    this.live = false;
    setTimeout(() => this.onend && this.onend(), 40);
  }
  abort() {
    if (active === this) active = null;
    this.cut();
  }
}
globalThis.window = { SpeechRecognition: FakeRec };
const { Ear } = await import("../js/speech.js");
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

test("restarting right after a stop still ends up listening", { timeout: 5000 }, async () => {
  const ear = new Ear();
  let on = false;
  ear.start(() => {});
  await wait(30);
  ear.stop();
  ear.onState = (v) => (on = v);
  ear.start(() => {});
  await wait(1500);
  assert.equal(on, true, "the mic should show as on");
  assert.ok(ear.rec && ear.rec.live && active === ear.rec, "one live session, owned by the ear");
  ear.stop();
  await wait(100);
});

test("a stuck session is replaced and the mic comes back", { timeout: 5000 }, async () => {
  const ear = new Ear();
  ear.stallMs = 300;
  let on = false;
  ear.onState = (v) => (on = v);
  // The first session the ear starts hangs: it never starts and never ends.
  const realStart = FakeRec.prototype.start;
  let hung = null;
  FakeRec.prototype.start = function () {
    hung = this;
    FakeRec.prototype.start = realStart;
  };
  ear.start(() => {});
  await wait(2500);
  assert.ok(hung && ear.rec !== hung, "the stuck session was thrown away");
  assert.equal(on, true, "the mic should show as on");
  ear.stop();
  await wait(100);
});
