// Readies the funny reaction clips for the TV.
// Put the raw clips in videos/react-raw, named <game>-<right|wrong>-<n>.mp4
// (games: soccer, boards, baseball, basketball, kart, sumo, dodgeball, ninja, boss),
// and <game>-perfect-<n>.mp4 for a perfect game (every question right).
// Each is cut to at most 6 seconds (a perfect-game clip to 10), fitted to 1280x720, compressed, and saved in
// videos/react; then videos/react/index.json lists them for the phone.
// Run: node roku-tools/prep-reactions.mjs [--force]

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const rawDir = path.join(root, "videos", "react-raw");
const outDir = path.join(root, "videos", "react");
const GAMES = ["soccer", "boards", "baseball", "basketball", "kart", "sumo", "dodgeball", "ninja", "boss"];
const NAME = /^([a-z]+)-(right|wrong|perfect)-(\d+)\.(mp4|mov|webm|m4v)$/i;
const force = process.argv.includes("--force");
fs.mkdirSync(outDir, { recursive: true });

const secsOf = (file) => {
  const r = spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file], { encoding: "utf8" });
  return Number(r.stdout.trim()) || 0;
};
const hasAudio = (file) => {
  const r = spawnSync("ffprobe", ["-v", "error", "-select_streams", "a", "-show_entries", "stream=index", "-of", "csv=p=0", file], { encoding: "utf8" });
  return r.stdout.trim() !== "";
};

let made = 0;
for (const f of fs.existsSync(rawDir) ? fs.readdirSync(rawDir).sort() : []) {
  const m = f.match(NAME);
  if (!m) {
    console.log(`skip ${f}: name it like soccer-right-1.mp4`);
    continue;
  }
  const [, game, kind, n] = m;
  if (!GAMES.includes(game.toLowerCase())) {
    console.log(`skip ${f}: unknown game "${game}"`);
    continue;
  }
  const src = path.join(rawDir, f);
  const out = path.join(outDir, `${game.toLowerCase()}-${kind.toLowerCase()}-${n}.mp4`);
  if (!force && fs.existsSync(out) && fs.statSync(out).mtimeMs >= fs.statSync(src).mtimeMs) continue;
  const audio = hasAudio(src);
  const args = ["-y", "-loglevel", "error", "-i", src];
  if (!audio) args.push("-f", "lavfi", "-i", "anullsrc=r=44100:cl=stereo");
  args.push(
    "-t", kind.toLowerCase() === "perfect" ? "10" : "6",
    "-vf", "scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2:color=0x14213d,fps=30,format=yuv420p",
    "-c:v", "libx264", "-profile:v", "high", "-level", "4.0", "-preset", "slow", "-crf", "26", "-maxrate", "2500k", "-bufsize", "5000k",
    "-c:a", "aac", "-b:a", "96k", "-ac", "2",
  );
  // 0:V skips cover-art pictures some apps (Grok) put in the file.
  if (audio) args.push("-map", "0:V:0", "-map", "0:a:0", "-af", "loudnorm=I=-18:TP=-2:LRA=11");
  else args.push("-shortest", "-map", "0:V:0", "-map", "1:a:0");
  args.push("-movflags", "+faststart", out);
  const r = spawnSync("ffmpeg", args, { encoding: "utf8" });
  if (r.status !== 0) console.log(`FAILED ${f}: ${r.stderr}`);
  else {
    made += 1;
    console.log(`ok ${path.basename(out)} ${(fs.statSync(out).size / 1e6).toFixed(1)} MB`);
  }
}

// The list the phone reads.
const index = {};
for (const f of fs.readdirSync(outDir).sort()) {
  const m = f.match(/^([a-z]+)-(right|wrong|perfect)-(\d+)\.mp4$/);
  if (!m) continue;
  const secs = Math.round(secsOf(path.join(outDir, f)) * 10) / 10;
  ((index[m[1]] ||= {})[m[2]] ||= []).push({ file: `videos/react/${f}`, secs });
}
fs.writeFileSync(path.join(outDir, "index.json"), JSON.stringify(index, null, 1) + "\n");
const count = Object.values(index).reduce((a, g) => a + (g.right || []).length + (g.wrong || []).length + (g.perfect || []).length, 0);
console.log(`${made} new, ${count} clips listed in videos/react/index.json`);
