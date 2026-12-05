// Snapshot the phone sends and the TV renders. v is always 1.

export const SCREENS = ["question", "tier", "idle"];
export const TIERS = ["good", "great", "miss"];
export const COMPASS = ["North", "East", "South", "West"];

export const fixture = {
  v: 1,
  rev: 1,
  screen: "question",
  prompt: "What is the Korean word for front stance?",
  choices: [
    { n: 1, label: "Ap Kubi", compass: "North" },
    { n: 2, label: "Dwi Kubi", compass: "East" },
    { n: 3, label: "Joon Kubi", compass: "South" },
    { n: 4, label: "Kima Seogi", compass: "West" },
  ],
  tier: null,
  banner: null,
};

function isInt(n) {
  return typeof n === "number" && Number.isInteger(n);
}

export function validate(snapshot) {
  if (snapshot === null || typeof snapshot !== "object" || Array.isArray(snapshot)) {
    return { ok: false, error: "snapshot must be an object" };
  }
  if (snapshot.v !== 1) return { ok: false, error: "v must be 1" };
  if (!isInt(snapshot.rev) || snapshot.rev < 0) {
    return { ok: false, error: "rev must be an integer >= 0" };
  }
  if (!SCREENS.includes(snapshot.screen)) {
    return { ok: false, error: "screen must be question, tier, or idle" };
  }
  if (typeof snapshot.prompt !== "string") {
    return { ok: false, error: "prompt must be a string" };
  }
  if (!Array.isArray(snapshot.choices) || snapshot.choices.length > 4) {
    return { ok: false, error: "choices must be an array of at most 4" };
  }
  if (snapshot.screen === "question" && snapshot.choices.length < 1) {
    return { ok: false, error: "question screen needs at least one choice" };
  }
  const seen = new Set();
  for (const choice of snapshot.choices) {
    if (choice === null || typeof choice !== "object") {
      return { ok: false, error: "choice must be an object" };
    }
    if (!isInt(choice.n) || choice.n < 1 || choice.n > 4) {
      return { ok: false, error: "choice n must be an integer 1-4" };
    }
    if (seen.has(choice.n)) return { ok: false, error: "choice n must be unique" };
    seen.add(choice.n);
    if (typeof choice.label !== "string" || choice.label.length === 0) {
      return { ok: false, error: "choice label must be a non-empty string" };
    }
    if (!COMPASS.includes(choice.compass)) {
      return { ok: false, error: "compass must be North, East, South, or West" };
    }
  }
  if (snapshot.tier !== null && !TIERS.includes(snapshot.tier)) {
    return { ok: false, error: "tier must be null, good, great, or miss" };
  }
  if (snapshot.banner !== null && typeof snapshot.banner !== "string") {
    return { ok: false, error: "banner must be a string or null" };
  }
  return { ok: true };
}
