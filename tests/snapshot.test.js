import test from "node:test";
import assert from "node:assert/strict";
import { fixture, validate } from "../js/snapshot.js";

test("fixture is a valid question snapshot", () => {
  assert.equal(validate(fixture).ok, true);
  assert.equal(fixture.v, 1);
  assert.equal(fixture.choices.length, 4);
  assert.equal(fixture.tier, null);
  assert.equal(fixture.banner, null);
});

test("rejects bad snapshots", () => {
  assert.equal(validate(null).ok, false);
  assert.equal(validate({ ...fixture, v: 2 }).ok, false);
  assert.equal(validate({ ...fixture, rev: 1.5 }).ok, false);
  assert.equal(validate({ ...fixture, screen: "drill" }).ok, false);
  assert.equal(validate({ ...fixture, prompt: 3 }).ok, false);
  assert.equal(validate({ ...fixture, tier: "ok" }).ok, false);
  assert.equal(validate({ ...fixture, banner: 1 }).ok, false);
  const badChoice = {
    ...fixture,
    choices: [{ n: 5, label: "X", compass: "North" }],
  };
  assert.equal(validate(badChoice).ok, false);
  const badCompass = {
    ...fixture,
    choices: [{ n: 1, label: "X", compass: "Up" }],
  };
  assert.equal(validate(badCompass).ok, false);
  const dup = {
    ...fixture,
    choices: [
      { n: 1, label: "A", compass: "North" },
      { n: 1, label: "B", compass: "East" },
    ],
  };
  assert.equal(validate(dup).ok, false);
  assert.equal(validate({ ...fixture, screen: "question", choices: [] }).ok, false);
});

test("idle and tier may omit choices", () => {
  assert.equal(
    validate({ ...fixture, screen: "idle", prompt: "", choices: [], tier: null, banner: null }).ok,
    true
  );
  assert.equal(
    validate({
      ...fixture,
      screen: "tier",
      prompt: "",
      choices: [],
      tier: "great",
      banner: "Great!",
    }).ok,
    true
  );
});
