// Speech answer matching. English only.

const NUMBER_WORDS = {
  0: "zero", 1: "one", 2: "two", 3: "three", 4: "four", 5: "five",
  6: "six", 7: "seven", 8: "eight", 9: "nine", 10: "ten",
};

const FILLER = new Set(["the", "a", "an", "um", "uh", "it", "is", "its", "it's", "i", "think", "like", "um", "uhh", "umm", "hmm", "so", "of"]);

export function normalize(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/-/g, " ")
    .replace(/[^a-z0-9 ]+/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => (NUMBER_WORDS[w] !== undefined ? NUMBER_WORDS[w] : w))
    .map((w) => w.replace(/s$/, "").replace(/ing$/, ""))
    .filter((w) => !FILLER.has(w));
}

export function editDistance(a, b) {
  const m = a.length;
  const n = b.length;
  const d = Array.from({ length: m + 1 }, (_, i) => [i, ...new Array(n).fill(0)]);
  for (let j = 1; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
  }
  return d[m][n];
}

function wordClose(heard, want) {
  if (heard === want) return true;
  if (want.length <= 3) return false;
  return editDistance(heard, want) <= (want.length >= 7 ? 2 : 1);
}

// True when every word of one accepted answer is in what was heard, in order.
export function matchesAnswer(transcript, accepts) {
  const heard = normalize(transcript);
  if (heard.length === 0) return false;
  for (const accept of accepts) {
    const want = normalize(accept);
    if (want.length === 0) continue;
    let pos = 0;
    let ok = true;
    for (const w of want) {
      let found = -1;
      for (let i = pos; i < heard.length; i++) {
        if (wordClose(heard[i], w)) {
          found = i;
          break;
        }
      }
      if (found < 0) {
        ok = false;
        break;
      }
      pos = found + 1;
    }
    if (ok) return true;
  }
  return false;
}

const PICK4 = {
  one: 0, won: 0, wan: 0, first: 0, north: 0,
  two: 1, to: 1, too: 1, second: 1, west: 1,
  three: 2, tree: 2, free: 2, third: 2, east: 2,
  four: 3, for: 3, fore: 3, fourth: 3, south: 3,
};
const PICK2 = {
  one: 0, won: 0, wan: 0, first: 0, left: 0, lef: 0, west: 0,
  two: 1, to: 1, too: 1, second: 1, right: 1, write: 1, rite: 1, wright: 1, east: 1,
};

// Returns the 0-based choice, or -1 when no pick word was heard.
// Uses the last pick word, so "um one no two" picks two.
export function parsePick(transcript, count) {
  const table = count === 4 ? PICK4 : PICK2;
  const words = String(transcript || "")
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => (NUMBER_WORDS[w] !== undefined ? NUMBER_WORDS[w] : w));
  let pick = -1;
  for (const w of words) {
    if (table[w] !== undefined) pick = table[w];
  }
  return pick;
}

// Rough sound-alike spelling, so an English recognizer's "cup" can match "Gup".
function soundKey(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^a-z ]+/g, " ")
    .replace(/ph/g, "f")
    .replace(/ck|c|q|g/g, "k")
    .replace(/x/g, "ks")
    .replace(/z/g, "s")
    .replace(/[dt]/g, "t")
    .replace(/[bp]/g, "p")
    .replace(/[vw]/g, "f")
    .replace(/y/g, "i")
    .replace(/ee|ea/g, "i")
    .replace(/oo|ou/g, "u")
    .replace(/h/g, "")
    .replace(/(.)\1+/g, "$1")
    .split(/\s+/)
    .filter(Boolean);
}

function spanScore(heardWords, choiceWords) {
  const want = choiceWords.join("");
  if (!want) return 1;
  let best = 1;
  for (let k = Math.max(1, choiceWords.length - 1); k <= choiceWords.length + 1; k++) {
    for (let i = 0; i + k <= heardWords.length; i++) {
      const got = heardWords.slice(i, i + k).join("");
      best = Math.min(best, editDistance(got, want) / Math.max(got.length, want.length));
    }
  }
  return best;
}

// Matches what was said against the words on the tiles themselves (a Korean or
// Japanese term, or an English meaning). Returns the 0-based choice, or -1 when
// nothing is a clear match.
export function matchChoice(transcripts, choices) {
  const scores = choices.map((c) => {
    const want = soundKey(String(c).replace(/[()]/g, " "));
    let best = 1;
    for (const t of transcripts) best = Math.min(best, spanScore(soundKey(t), want));
    return best;
  });
  let bestIdx = -1;
  for (let i = 0; i < scores.length; i++) if (bestIdx < 0 || scores[i] < scores[bestIdx]) bestIdx = i;
  if (bestIdx < 0 || scores[bestIdx] > 0.34) return -1;
  const others = scores.filter((_, i) => i !== bestIdx);
  if (others.some((s) => s - scores[bestIdx] < 0.2)) return -1;
  return bestIdx;
}
