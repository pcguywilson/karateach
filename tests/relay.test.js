import test from "node:test";
import assert from "node:assert/strict";
import { fixture } from "../js/snapshot.js";
import { corsFor, decideStore, isValidCode, PAGES_ORIGIN } from "../relay/src/room.js";

function body(snapshot) {
  return JSON.stringify(snapshot);
}

test("code format is 4-6 uppercase letters or digits", () => {
  assert.equal(isValidCode("AB12"), true);
  assert.equal(isValidCode("ABC123"), true);
  assert.equal(isValidCode("ABC"), false);
  assert.equal(isValidCode("ABCDEFG"), false);
  assert.equal(isValidCode("ab12"), false);
  assert.equal(isValidCode("AB-2"), false);
});

test("rev must increase", () => {
  const first = decideStore(null, body(fixture));
  assert.equal(first.ok, true);
  const older = decideStore(first.snapshot, body({ ...fixture, rev: 1 }));
  assert.equal(older.ok, false);
  assert.equal(older.status, 409);
  const newer = decideStore(first.snapshot, body({ ...fixture, rev: 2 }));
  assert.equal(newer.ok, true);
  assert.equal(newer.snapshot.rev, 2);
});

test("rejects an invalid snapshot and an oversized body", () => {
  const bad = decideStore(null, body({ ...fixture, screen: "nope" }));
  assert.equal(bad.ok, false);
  assert.equal(bad.status, 400);
  const huge = decideStore(null, "x".repeat(8192));
  assert.equal(huge.ok, false);
  assert.equal(huge.status, 413);
});

test("CORS allows the Pages origin on POST and anyone on GET", () => {
  const postOk = corsFor("POST", PAGES_ORIGIN);
  assert.equal(postOk.ok, true);
  assert.equal(postOk.headers["Access-Control-Allow-Origin"], PAGES_ORIGIN);
  const postNo = corsFor("POST", "https://example.com");
  assert.equal(postNo.ok, false);
  const getAny = corsFor("GET", null);
  assert.equal(getAny.ok, true);
  assert.equal(getAny.headers["Access-Control-Allow-Origin"], "*");
  const getOther = corsFor("GET", "https://example.com");
  assert.equal(getOther.ok, true);
});

import { decidePlayer, playerKey } from "../relay/src/room.js";
import { mergePlayers } from "../js/cloud.js";

test("saved players: key from name, newer copies only", () => {
  assert.equal(playerKey("Conor W."), "conorw");
  const body = (o) => JSON.stringify({ name: "Conor", updated: 10, coins: 5, ...o });
  assert.equal(decidePlayer("conor", null, body()).ok, true);
  assert.equal(decidePlayer("conor", { updated: 10 }, body()).status, 409);
  assert.equal(decidePlayer("other", null, body()).status, 400);
  assert.equal(decidePlayer("con/or", null, body()).status, 404);
  assert.equal(decidePlayer("conor", null, JSON.stringify({ name: "Conor" })).status, 400);
});

test("merging saved players keeps the phone's id and takes the newer copy", () => {
  const local = [{ id: "p1", name: "Conor", updated: 5, coins: 1 }];
  assert.equal(mergePlayers(local, [{ name: "conor", updated: 9, coins: 50 }]), true);
  assert.equal(local[0].id, "p1");
  assert.equal(local[0].coins, 50);
  assert.equal(mergePlayers(local, [{ name: "Conor", updated: 3, coins: 0 }]), false);
  mergePlayers(local, [{ name: "Dad", updated: 1, coins: 2 }]);
  assert.equal(local.length, 2);
});
