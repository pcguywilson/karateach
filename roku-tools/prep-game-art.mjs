// Readies the new-look game pictures for the TV (the art test switch).
// Reads art/<game>-raw (pictures on plain bright green, made from
// the art prompt files), cuts the green out, crops each picture to what is in it and scales
// it, then writes roku/images/nl/<game>_<name>.png and roku/images/nl/sizes.json.
// One scale for each character, so a character is the same size in every pose and
// every game. Run: node roku-tools/prep-game-art.mjs
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(root, "roku", "images", "nl");
fs.mkdirSync(out, { recursive: true });
const rawPath = (game, name) => path.join(root, "art", `${game}-raw`, `${name}.png`);
const size = (f) => spawnSync("ffprobe", ["-v", "error", "-show_entries", "stream=width,height", "-of", "csv=p=0", f], { encoding: "utf8" }).stdout.trim().split(",").map(Number);
function readRgba(f) {
  const [w, h] = size(f);
  const buf = spawnSync("ffmpeg", ["-v", "error", "-i", f, "-f", "rawvideo", "-pix_fmt", "rgba", "-"], { maxBuffer: 1 << 30 }).stdout;
  return { w, h, px: buf };
}
function writePng(img, f, scaleTo) {
  const args = ["-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", `${img.w}x${img.h}`, "-i", "-"];
  if (scaleTo) args.push("-vf", `scale=${scaleTo[0]}:${scaleTo[1]}:flags=lanczos`);
  args.push("-pix_fmt", "rgba", f);
  const r = spawnSync("ffmpeg", args, { input: img.px });
  if (r.status) throw new Error(String(r.stderr));
}

// Cut out the bright green: near-pure green anywhere, plus green-ish pixels joined to
// the edge of the picture; then soften and de-green the pixels along the cut.
function key(img, erase = null) {
  const { w, h, px } = img;
  const n = w * h;
  const dist = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const r = px[i * 4], g = px[i * 4 + 1], b = px[i * 4 + 2];
    dist[i] = Math.hypot(r, 255 - g, b);
  }
  const bg = new Uint8Array(n);
  const stack = [];
  for (let i = 0; i < n; i++) if (dist[i] < 60) { bg[i] = 1; stack.push(i); }
  while (stack.length) {
    const i = stack.pop();
    const x = i % w, y = (i / w) | 0;
    for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1]) {
      if (j >= 0 && !bg[j] && dist[j] < 120) { bg[j] = 1; stack.push(j); }
    }
  }
  if (erase) for (let y = erase[1]; y < h; y++) for (let x = erase[0]; x < w; x++) bg[y * w + x] = 1;
  for (let i = 0; i < n; i++) {
    if (bg[i]) { px[i * 4 + 3] = 0; continue; }
    const x = i % w, y = (i / w) | 0;
    let near = false;
    for (let dy = -2; dy <= 2 && !near; dy++) for (let dx = -2; dx <= 2 && !near; dx++) {
      const xx = x + dx, yy = y + dy;
      if (xx >= 0 && yy >= 0 && xx < w && yy < h && bg[yy * w + xx]) near = true;
    }
    if (!near) continue;
    const r = px[i * 4], g = px[i * 4 + 1], b = px[i * 4 + 2];
    const spill = g - Math.max(r, b);
    if (spill > 0) {
      px[i * 4 + 1] = Math.max(r, b);
      px[i * 4 + 3] = Math.max(0, Math.min(255, Math.round(255 - spill * 0.9)));
    }
  }
  return img;
}
function bbox(img) {
  const { w, h, px } = img;
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (px[(y * w + x) * 4 + 3] > 20) {
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  return [x0, y0, x1 - x0 + 1, y1 - y0 + 1];
}
// Puts the cropped picture on a canvas of cw x ch (in source pixels), feet at the bottom centre.
function onCanvas(img, box, cw, ch) {
  const c = { w: cw, h: ch, px: Buffer.alloc(cw * ch * 4) };
  const ox = Math.round((cw - box[2]) / 2), oy = ch - box[3];
  for (let y = 0; y < box[3]; y++) for (let x = 0; x < box[2]; x++) {
    const tx = ox + x, ty = oy + y;
    if (tx < 0 || ty < 0 || tx >= cw || ty >= ch) continue;
    img.px.copy(c.px, (ty * cw + tx) * 4, ((box[1] + y) * img.w + box[0] + x) * 4, ((box[1] + y) * img.w + box[0] + x) * 4 + 4);
  }
  return c;
}


function crop(img, box) {
  const c = { w: box[2], h: box[3], px: Buffer.alloc(box[2] * box[3] * 4) };
  for (let y = 0; y < box[3]; y++) img.px.copy(c.px, y * box[2] * 4, ((box[1] + y) * img.w + box[0]) * 4, ((box[1] + y) * img.w + box[0] + box[2]) * 4);
  return c;
}
// Cuts out a sky-blue background joined to the edge (the sumo ring came on blue).
function keyBlue(img) {
  const { w, h, px } = img;
  const isBg = (i) => { const r = px[i * 4], g = px[i * 4 + 1], b = px[i * 4 + 2]; return b > 150 && b > r + 60 && b >= g; };
  const bg = new Uint8Array(w * h);
  const stack = [];
  for (let x = 0; x < w; x++) for (const y of [0, h - 1]) { const i = y * w + x; if (isBg(i)) { bg[i] = 1; stack.push(i); } }
  for (let y = 0; y < h; y++) for (const x of [0, w - 1]) { const i = y * w + x; if (isBg(i) && !bg[i]) { bg[i] = 1; stack.push(i); } }
  while (stack.length) {
    const i = stack.pop(); const x = i % w, y = (i / w) | 0;
    for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1]) if (j >= 0 && !bg[j] && isBg(j)) { bg[j] = 1; stack.push(j); }
  }
  for (let i = 0; i < w * h; i++) if (bg[i]) px[i * 4 + 3] = 0;
  return img;
}

const MEASURE = process.argv.includes("--measure");
const sizes = {};
// Cuts out, crops, scales by s (output pixels per source pixel) and writes one picture.
function cut(game, name, s, opts = {}) {
  let img = readRgba(rawPath(opts.from || game, name));
  img = opts.blue ? keyBlue(img) : key(img, opts.erase || null);
  const box = bbox(img);
  if (MEASURE) { console.log(`${game}/${name} box ${box.join(",")}`); return; }
  const W = Math.max(2, Math.round(box[2] * s)), H = Math.max(2, Math.round(box[3] * s));
  const id = `${game}_${name.replace(/-/g, "_")}`;
  writePng(crop(img, box), path.join(out, `${id}.png`), [W, H]);
  sizes[id] = [W, H];
  console.log(`ok ${id} ${W}x${H}`);
}
// Fits a picture's content into a w x h box, keeping its shape.
function fit(game, name, w, h, opts = {}) {
  let img = readRgba(rawPath(opts.from || game, name));
  img = opts.blue ? keyBlue(img) : key(img);
  const box = bbox(img);
  cut(game, name, Math.min(w / box[2], h / box[3]), opts);
}
function back(game, name, w, h) {
  if (MEASURE) return;
  const id = `${game}_${name.replace(/-/g, "_")}`;
  spawnSync("ffmpeg", ["-v", "error", "-y", "-i", rawPath(game, name), "-vf", `scale=${w}:${h}:flags=lanczos`, "-q:v", "4", path.join(out, `${id}.jpg`)]);
  sizes[id] = [w, h];
  console.log(`ok ${id} ${w}x${h}`);
}

// The kid: one scale everywhere. KID is output pixels per source pixel.
const KID = Number(process.env.KID || 0.45);
const kidPoses = {
  boss: ["kid-boss-punch", "kid-boss-kick", "kid-boss-wobble"],
  ninja: ["kid-ninja-ready", "kid-ninja-throw"],
  basketball: ["kid-hoops-ready", "kid-hoops-shoot"],
  baseball: ["kid-bat-ready", "kid-bat-swing"],
  sumo: ["kid-sumo-push", "kid-sumo-stomp"],
  boards: ["kid-chop", "kid-board-kick", "kid-ouch-hand"],
};
for (const [g, list] of Object.entries(kidPoses)) for (const n of list) cut(g, n, KID);
// Shared poses from the soccer set (the ball erased from kid-ready).
cut("all", "kid-ready", KID, { from: "soccer", erase: [690, 640] });
cut("all", "kid-cheer", KID, { from: "soccer" });

// A character or prop family: scaled so the first picture's content is h tall (or fits
// w x h), and every other picture in the family gets the same scale.
function family(game, names, w, h) {
  const img = key(readRgba(rawPath(game, names[0])));
  const box = bbox(img);
  const s = Math.min(w / box[2], h / box[3]);
  for (const n of names) cut(game, n, s);
}

// Boss battle
back("boss", "boss-arena-back", 1920, 1080);
back("boss", "boss-arena-floor", 1920, 540);
fit("boss", "minion-crowd", 1920, 420);
family("boss", ["grumbles-ready", "grumbles-ouch", "grumbles-dizzy", "grumbles-laugh"], 520, 500);
// Ninja
back("ninja", "ninja-garden-back", 1920, 1080);
back("ninja", "ninja-garden-floor", 1920, 540);
fit("ninja", "ninja-target", 340, 440);
fit("ninja", "ninja-star", 100, 100);
fit("ninja", "minion-ninja-peek", 260, 300);
// Basketball
back("basketball", "gym-back", 1920, 1080);
back("basketball", "gym-floor", 1920, 540);
family("basketball", ["hoop", "hoop-swish"], 320, 440);
fit("basketball", "minion-hoops-block", 330, 330);
// Kart
back("kart", "track-back", 1920, 1080);
back("kart", "track-road", 1920, 540);
fit("kart", "kart-kid", 380, 260);
// The boost picture draws a smaller kart with flames behind it: match the kart's height.
fit("kart", "kart-kid-boost", 600, 245);
family("kart", ["kart-minion", "kart-minion-spin"], 380, 260);
// Baseball
back("baseball", "ballpark-back", 1920, 1080);
back("baseball", "ballpark-field", 1920, 540);
family("baseball", ["minion-pitch-ready", "minion-pitch-throw", "minion-pitch-shock"], 330, 330);
// Dodgeball
back("dodgeball", "court-back", 1920, 1080);
back("dodgeball", "court-floor", 1920, 540);
family("dodgeball", ["minion-dodge-ready", "minion-dodge-bonk", "minion-dodge-catch"], 340, 320);
// Sumo
back("sumo", "sumo-hall-back", 1920, 1080);
fit("sumo", "sumo-ring", 1700, 640, { blue: true });
family("sumo", ["minion-sumo-ready", "minion-sumo-wobble", "minion-sumo-out"], 380, 360);
// Boards
back("boards", "dojo-back", 1920, 1080);
back("boards", "dojo-floor", 1920, 540);
family("boards", ["board-whole", "board-broken"], 300, 400);

if (!MEASURE) fs.writeFileSync(path.join(out, "sizes.json"), JSON.stringify(sizes) + "\n");
