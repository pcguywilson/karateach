// Pure room rules. No Workers runtime. Node tests import this file.

import { validate } from "../../js/snapshot.js";

export const MAX_BYTES = 8192;
export const PAGES_ORIGIN = "https://pcguywilson.github.io";
const CODE_RE = /^[A-Z0-9]{4,6}$/;

export function isValidCode(code) {
  return typeof code === "string" && CODE_RE.test(code);
}

export function byteLength(text) {
  return new TextEncoder().encode(text).length;
}

// GET (and a GET preflight) is open because the Roku sends no Origin.
// POST is limited to the Pages origin.
export function corsFor(method, origin) {
  const m = String(method || "").toUpperCase();
  if (m === "GET" || m === "HEAD") {
    return {
      ok: true,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type",
      },
    };
  }
  const allowed = origin === PAGES_ORIGIN;
  return {
    ok: allowed,
    headers: allowed
      ? {
          "Access-Control-Allow-Origin": PAGES_ORIGIN,
          "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type",
          Vary: "Origin",
        }
      : { Vary: "Origin" },
  };
}

// prev is the stored snapshot or null. rawText is the POST body.
// Stores only when the snapshot is valid and rev is strictly newer.
export function decideStore(prev, rawText) {
  const size = byteLength(rawText);
  if (size >= MAX_BYTES) {
    return { ok: false, status: 413, error: "snapshot is 8 KB or larger" };
  }
  let next;
  try {
    next = JSON.parse(rawText);
  } catch {
    return { ok: false, status: 400, error: "body is not JSON" };
  }
  const checked = validate(next);
  if (!checked.ok) return { ok: false, status: 400, error: checked.error };
  if (prev && !(next.rev > prev.rev)) {
    return { ok: false, status: 409, error: "rev is not newer" };
  }
  return { ok: true, status: 200, snapshot: next };
}
