// Saved players on the relay, one per name in a TV room, so a new phone picks up a
// player's coins, stars and word scores. The phone keeps working without it.

import { RELAY_URL } from "./link.js";

export function playerKey(name) {
  return String(name || "").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 24);
}

function base(code) {
  return /^[A-Z0-9]{4,6}$/.test(code || "") ? `${RELAY_URL}/rooms/${code}/players` : null;
}

export async function fetchPlayers(code) {
  const url = base(code);
  if (!url) return [];
  try {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) return [];
    const list = await res.json();
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

const timers = new Map();
// Saves a player a moment after the last change, so a burst of answers is one upload.
export function pushPlayer(code, p, delay = 1500) {
  const url = base(code);
  const key = playerKey(p && p.name);
  if (!url || !key) return;
  clearTimeout(timers.get(key));
  timers.set(
    key,
    setTimeout(() => {
      timers.delete(key);
      fetch(`${url}/${key}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(p),
        keepalive: true,
      }).catch(() => {});
    }, delay)
  );
}

export function deletePlayer(code, name) {
  const url = base(code);
  const key = playerKey(name);
  if (!url || !key) return;
  fetch(`${url}/${key}`, { method: "DELETE" }).catch(() => {});
}

// Merges saved players into the phone's list: a name the phone doesn't have is added,
// and a saved copy newer than the phone's replaces it (keeping the phone's id).
// Returns true when anything changed.
export function mergePlayers(local, remote) {
  let changed = false;
  for (const r of remote) {
    if (!r || typeof r.name !== "string") continue;
    const key = playerKey(r.name);
    const mine = local.find((p) => playerKey(p.name) === key);
    if (!mine) {
      local.push({ ...r, id: `p${Date.now()}${Math.floor(Math.random() * 1000)}` });
      changed = true;
    } else if ((r.updated || 0) > (mine.updated || 0)) {
      const id = mine.id;
      for (const k of Object.keys(mine)) delete mine[k];
      Object.assign(mine, r, { id });
      changed = true;
    }
  }
  return changed;
}
