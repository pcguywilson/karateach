// Readies the story clips for the TV.
// Put the raw clips in videos/story-raw, named story-<scene>.mp4 (story-opening.mp4,
// story-mid-soccer-1.mp4, story-won-kart.mp4, story-finale.mp4 ...).
// Each is fitted to 1280x720, and the scene's narration (audio/en/story-<scene>.mp3)
// is mixed over the clip's own sound, so the TV plays one stream. When the narration
// runs longer than the clip, the last frame holds. Saved in videos/story, listed in
// videos/story/index.json for the phone. Scenes without a clip keep the cartoon version.
// Run: node roku-tools/prep-story.mjs [--force]

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const rawDir = path.join(root, "videos", "story-raw");
const outDir = path.join(root, "videos", "story");
const NAME = /^story-([a-z0-9-]+)\.(mp4|mov|webm|m4v)$/i;
const force = process.argv.includes("--force");
fs.mkdirSync(outDir, { recursive: true });

const probe = (file, args) => spawnSync("ffprobe", ["-v", "error", ...args, file], { encoding: "utf8" }).stdout.trim();
const secsOf = (file) => Number(probe(file, ["-show_entries", "format=duration", "-of", "csv=p=0"])) || 0;
const hasAudio = (file) => probe(file, ["-select_streams", "a", "-show_entries", "stream=index", "-of", "csv=p=0"]) !== "";

let made = 0;
for (const f of fs.existsSync(rawDir) ? fs.readdirSync(rawDir).sort() : []) {
  const m = f.match(NAME);
  if (!m) {
    console.log(`skip ${f}: name it like story-opening.mp4`);
    continue;
  }
  const id = m[1].toLowerCase();
  const voice = path.join(root, "audio", "en", `story-${id}.mp3`);
  if (!fs.existsSync(voice)) {
    console.log(`skip ${f}: no scene called "${id}" (no audio/en/story-${id}.mp3)`);
    continue;
  }
  const src = path.join(rawDir, f);
  const out = path.join(outDir, `${id}.mp4`);
  if (!force && fs.existsSync(out) && fs.statSync(out).mtimeMs >= fs.statSync(src).mtimeMs) continue;
  const clipSecs = secsOf(src);
  const total = Math.min(20, Math.max(clipSecs, secsOf(voice) + 1.2));
  const hold = Math.max(0, total - clipSecs + 0.1);
  const audio = hasAudio(src);
  const args = ["-y", "-loglevel", "error", "-i", src, "-i", voice];
  if (!audio) args.push("-f", "lavfi", "-t", String(total), "-i", "anullsrc=r=44100:cl=stereo");
  const bed = audio ? "[0:a:0]" : "[2:a:0]";
  const filter = [
    `[0:V:0]scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2:color=0x14213d,fps=30,tpad=stop_mode=clone:stop_duration=${hold.toFixed(2)},format=yuv420p[v]`,
    // The clip's own sound sits under the narration.
    `${bed}aresample=44100,volume=0.35,apad[bed]`,
    `[1:a:0]aresample=44100,adelay=300:all=1,apad[nar]`,
    `[bed][nar]amix=inputs=2:duration=longest:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=11[a]`,
  ].join(";");
  args.push(
    "-filter_complex", filter, "-map", "[v]", "-map", "[a]", "-t", total.toFixed(2),
    "-c:v", "libx264", "-profile:v", "high", "-level", "4.0", "-preset", "slow", "-crf", "26", "-maxrate", "2500k", "-bufsize", "5000k",
    "-c:a", "aac", "-b:a", "96k", "-ac", "2", "-movflags", "+faststart", out
  );
  const r = spawnSync("ffmpeg", args, { encoding: "utf8" });
  if (r.status !== 0) console.log(`FAILED ${f}: ${r.stderr}`);
  else {
    made += 1;
    console.log(`ok ${path.basename(out)} ${total.toFixed(1)}s ${(fs.statSync(out).size / 1e6).toFixed(1)} MB`);
  }
}

const index = {};
for (const f of fs.readdirSync(outDir).sort()) {
  const m = f.match(/^([a-z0-9-]+)\.mp4$/);
  if (!m) continue;
  index[m[1]] = { file: `videos/story/${f}`, secs: Math.round(secsOf(path.join(outDir, f)) * 10) / 10 };
}
fs.writeFileSync(path.join(outDir, "index.json"), JSON.stringify(index, null, 1) + "\n");
console.log(`${made} new, ${Object.keys(index).length} story clips listed in videos/story/index.json`);
