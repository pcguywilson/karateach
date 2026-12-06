"""Makes the Karateach voice clips listed in a recording list CSV.

The CSV is the only source of truth: each row's "file", "voice" and "text to speak"
columns say what to make. Existing files are skipped unless --force is given.
To fix one clip, edit its "text to speak" cell, delete the MP3 and run again.
A row's "rate" cell (such as -45% for the slow copies) overrides --rate.

    pip install edge-tts
    python make_clips.py audio/RECORDING-LIST.csv [--force] [--rate=-10%] [--no-polish]

Each new clip is polished with ffmpeg: silence trimmed from both ends (keeping a
short tail), loudness evened out so the three voices match, and a short lead-in
and tail of silence added so no player clips the first or last sound. --polish-all runs
that pass over every clip again.
"""

import asyncio
import csv
import os
import shutil
import subprocess
import sys

RETRIES = 3


async def synthesize(text, voice, out_path, rate):
    """The one place that calls a TTS provider. Swap this to change providers."""
    import edge_tts

    await edge_tts.Communicate(text, voice, rate=rate).save(out_path)


# Trim leading and trailing silence, keep a short tail, then even out loudness.
POLISH_FILTER = (
    "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05,"
    "areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.15,areverse,"
    "loudnorm=I=-16:TP=-1.5:LRA=11,"
    # A short lead-in so a player starting the stream never clips the first sound.
    "adelay=300:all=1,apad=pad_dur=0.25"
)


def polish(path):
    if not shutil.which("ffmpeg"):
        raise RuntimeError("ffmpeg not found")
    tmp = path + ".polish.mp3"
    subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", "-i", path, "-af", POLISH_FILTER,
         "-ar", "24000", "-ac", "1", "-b:a", "48k", tmp],
        check=True,
    )
    os.replace(tmp, path)


def read_rows(csv_path):
    with open(csv_path, encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


async def make_one(row, force, rate, do_polish):
    out_path = row["file"]
    if not force and os.path.exists(out_path) and os.path.getsize(out_path) > 0:
        return "skip"
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    tmp_path = out_path + ".part"
    for attempt in range(1, RETRIES + 1):
        try:
            await synthesize(row["text to speak"], row["voice"], tmp_path, (row.get("rate") or "").strip() or rate)
            if os.path.getsize(tmp_path) == 0:
                raise RuntimeError("empty file")
            os.replace(tmp_path, out_path)
            if do_polish:
                polish(out_path)
            return "ok"
        except Exception as e:  # network errors, empty audio
            if attempt == RETRIES:
                if os.path.exists(tmp_path):
                    os.remove(tmp_path)
                return f"fail ({e})"
            await asyncio.sleep(2 * attempt)


async def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    force = "--force" in sys.argv
    rate = next((a.split("=", 1)[1] for a in sys.argv if a.startswith("--rate=")), "-10%")
    if not args:
        print(__doc__)
        sys.exit(2)
    do_polish = "--no-polish" not in sys.argv
    counts = {"ok": 0, "skip": 0, "fail": 0}
    rows = read_rows(args[0])
    if "--polish-all" in sys.argv:
        for row in rows:
            polish(row["file"])
            print(f"polished {row['file']}")
        return
    for row in rows:
        result = await make_one(row, force, rate, do_polish)
        counts[result.split(" ")[0]] += 1
        print(f"{result:5} {row['file']}  {row['text to speak']}")
    print(f"\nok {counts['ok']}, skip {counts['skip']}, fail {counts['fail']}")
    sys.exit(1 if counts["fail"] else 0)


if __name__ == "__main__":
    asyncio.run(main())
