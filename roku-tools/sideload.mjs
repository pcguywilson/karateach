import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const channelDir = path.join(repoRoot, "roku");
const ip = process.env.ROKU_IP;
const pass = process.env.ROKU_DEV_PASS;

if (!ip || !pass) {
  console.log("skip: ROKU_IP or ROKU_DEV_PASS unset");
  process.exit(0);
}

const zipPath = path.join(os.tmpdir(), "karateach-roku.zip");
if (fs.existsSync(zipPath)) fs.unlinkSync(zipPath);

// The voice clips ride in the package too (pkg:/audio/...), so the TV plays them
// without fetching anything.
const tar = spawnSync(path.join(process.env.SystemRoot || "C:\Windows", "System32", "tar.exe"), ["-a", "-c", "-f", zipPath, "--exclude", "*.csv", "--exclude", "*.md", "-C", channelDir, ...["manifest", "source", "components", "images", "sounds", "fonts"].filter((p) => fs.existsSync(path.join(channelDir, p))), "-C", repoRoot, "audio"], {
  stdio: "inherit",
  windowsHide: true,
});
if (tar.status !== 0) {
  console.error("zip failed");
  process.exit(tar.status || 1);
}

const curl = spawnSync(
  "curl.exe",
  [
    "--silent",
    "--show-error",
    "--digest",
    "-u",
    `rokudev:${pass}`,
    "-F",
    "mysubmit=Install",
    "-F",
    `archive=@${zipPath}`,
    "-w",
    "\n%{http_code}",
    `http://${ip}/plugin_install`,
  ],
  { encoding: "utf8", windowsHide: true }
);

if (curl.error) {
  console.error("sideload failed");
  process.exit(1);
}
const output = curl.stdout || "";
const lines = output.trim().split(/\r?\n/);
const httpCode = lines[lines.length - 1];
const page = lines.slice(0, -1).join("\n");
const messages = [...page.matchAll(/<font color="red">([^<]+)<\/font>/g)].map((m) => m[1]);
if (messages.length) console.log(messages.join("\n"));
else console.log(`http ${httpCode}`);
if (curl.status !== 0 || httpCode !== "200") process.exit(curl.status || 1);
if (messages.some((line) => /failure|error/i.test(line))) process.exit(1);
