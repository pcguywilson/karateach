// Readies the soccer art pilot pictures for the TV.
// Reads art/soccer-raw (pictures on a plain bright green background), cuts the green
// out, and writes roku/images/sp_*.png. Poses of one character share one scale and
// canvas, feet at the bottom centre, so swapping poses doesn't jump.
// Run: node roku-tools/prep-soccer-art.mjs
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const raw = path.join(root, "art", "soccer-raw");
const out = path.join(root, "roku", "images");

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

function poseSet(names, outW, outH, erase = {}) {
  const imgs = names.map((n) => key(readRgba(path.join(raw, `${n}.png`)), erase[n] || null));
  const boxes = imgs.map(bbox);
  const cw = Math.max(...boxes.map((b) => b[2])), ch = Math.max(...boxes.map((b) => b[3]));
  // One scale for the whole set, keeping the shape: fit the biggest box into outW x outH.
  const s = Math.min(outW / cw, outH / ch);
  const W = Math.round(cw * s), H = Math.round(ch * s);
  names.forEach((n, i) => {
    const f = path.join(out, `sp_${n.replace(/-/g, "_")}.png`);
    writePng(onCanvas(imgs[i], boxes[i], cw, ch), f, [W, H]);
    console.log(`ok ${path.basename(f)} ${W}x${H}`);
  });
  return [W, H];
}

const kid = poseSet(["kid-ready", "kid-runup", "kid-kick", "kid-cheer"], 520, 440, { "kid-ready": [690, 640] });
const keeper = poseSet(["keeper-ready", "keeper-dive-left", "keeper-dive-right", "keeper-catch"], 420, 300);
// The crowd and the bulging net are cut out but keep their own shape.
for (const [n, w, h] of [["crowd-strip", 1920, 480], ["goal-bulge", 800, 333]]) {
  const img = key(readRgba(path.join(raw, `${n}.png`)));
  const f = path.join(out, `sp_${n.replace(/-/g, "_")}.png`);
  writePng(img, f, [w, h]);
  console.log(`ok ${path.basename(f)} ${w}x${h}`);
}
// Backgrounds: no cut-out, just sized for the screen.
for (const [n, w, h] of [["stadium-back", 1920, 1080], ["pitch-front", 1920, 1080]]) {
  const f = path.join(out, `sp_${n.replace(/-/g, "_")}.jpg`);
  spawnSync("ffmpeg", ["-v", "error", "-y", "-i", path.join(raw, `${n}.png`), "-vf", `scale=${w}:${h}:flags=lanczos`, "-q:v", "3", f]);
  console.log(`ok ${path.basename(f)} ${w}x${h}`);
}
fs.writeFileSync(path.join(out, "sp_sizes.json"), JSON.stringify({ kid, keeper }) + "\n");
