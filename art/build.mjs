// Draws the TV art as SVG and renders each to a PNG in roku/images with headless Edge.
// Run: node art/build.mjs [name ...]

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(here, "..", "roku", "images");
const tmpDir = path.join(here, ".tmp");
fs.mkdirSync(tmpDir, { recursive: true });
fs.mkdirSync(outDir, { recursive: true });

const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const INK = "#14213d";
const SKIN = "#f5c9a0";
const SW = 8;

const S = (w, h, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><g stroke="${INK}" stroke-width="${SW}" stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`;

const BELTS = {
  yellow: ["#f7d224", null],
  orange: ["#f58a1f", null],
  green: ["#3daa4a", null],
  bluestripe: ["#3daa4a", "#1e5bd8"],
  blue: ["#1e5bd8", null],
};

function kid(belt) {
  const [c, stripe] = BELTS[belt];
  return S(300, 420, `
    <!-- legs -->
    <path d="M110 300 L92 392 L138 392 L150 318 L162 392 L208 392 L190 300 Z" fill="#fff"/>
    <ellipse cx="112" cy="398" rx="32" ry="14" fill="${SKIN}"/>
    <ellipse cx="188" cy="398" rx="32" ry="14" fill="${SKIN}"/>
    <!-- arms in guard -->
    <path d="M100 180 Q52 220 70 262" fill="none" stroke-width="34"/>
    <path d="M100 180 Q52 220 70 262" fill="none" stroke="#fff" stroke-width="18"/>
    <path d="M200 180 Q248 220 230 262" fill="none" stroke-width="34"/>
    <path d="M200 180 Q248 220 230 262" fill="none" stroke="#fff" stroke-width="18"/>
    <circle cx="70" cy="266" r="22" fill="${SKIN}"/>
    <circle cx="230" cy="266" r="22" fill="${SKIN}"/>
    <!-- gi top -->
    <path d="M98 168 Q150 150 202 168 L212 300 L88 300 Z" fill="#fff"/>
    <path d="M128 162 L150 222 L172 162" fill="none" stroke-width="6"/>
    <!-- belt -->
    <rect x="84" y="262" width="132" height="26" rx="6" fill="${c}"/>
    ${stripe ? `<rect x="104" y="262" width="16" height="26" fill="${stripe}" stroke-width="4"/>` : ""}
    <path d="M150 288 L136 330 M150 288 L166 328" stroke="${c}" stroke-width="14"/>
    <path d="M150 288 L136 330 M150 288 L166 328" fill="none" stroke-width="4" opacity="0"/>
    <rect x="140" y="268" width="20" height="18" rx="4" fill="${c}"/>
    <!-- head -->
    <circle cx="150" cy="96" r="66" fill="${SKIN}"/>
    <path d="M86 92 Q90 26 150 28 Q214 28 216 90 Q196 58 160 62 Q170 46 150 50 Q118 54 104 74 Q96 80 86 92 Z" fill="#5a3418"/>
    <circle cx="126" cy="100" r="9" fill="${INK}" stroke="none"/>
    <circle cx="176" cy="100" r="9" fill="${INK}" stroke="none"/>
    <circle cx="129" cy="97" r="3" fill="#fff" stroke="none"/>
    <circle cx="179" cy="97" r="3" fill="#fff" stroke="none"/>
    <path d="M124 128 Q150 152 178 128" fill="#fff" stroke-width="6"/>
    <circle cx="106" cy="124" r="9" fill="#ff9c9c" stroke="none" opacity=".7"/>
    <circle cx="196" cy="124" r="9" fill="#ff9c9c" stroke="none" opacity=".7"/>
    <path d="M110 74 L140 70" stroke-width="6"/><path d="M162 70 L192 74" stroke-width="6"/>
    <!-- headband -->
    <path d="M86 86 Q150 64 214 86" fill="none" stroke="#e8453c" stroke-width="14"/>
  `);
}

const HERO_SUIT = "#3daa4a";
const GOGGLE = "#f58a1f";
function heroHead(cx, cy) {
  return `
    <circle cx="${cx}" cy="${cy}" r="56" fill="${HERO_SUIT}"/>
    <path d="M${cx - 50} ${cy - 18} Q${cx} ${cy - 40} ${cx + 50} ${cy - 18}" fill="none" stroke-width="6"/>
    <rect x="${cx - 52}" y="${cy - 12}" width="104" height="40" rx="20" fill="${GOGGLE}"/>
    <circle cx="${cx - 24}" cy="${cy + 8}" r="15" fill="#bdf3ff" stroke-width="6"/>
    <circle cx="${cx + 24}" cy="${cy + 8}" r="15" fill="#bdf3ff" stroke-width="6"/>
    <circle cx="${cx - 22}" cy="${cy + 8}" r="5" fill="${INK}" stroke="none"/>
    <circle cx="${cx + 26}" cy="${cy + 8}" r="5" fill="${INK}" stroke="none"/>
    <path d="M${cx - 16} ${cy + 38} Q${cx} ${cy + 50} ${cx + 18} ${cy + 36}" fill="none" stroke-width="6"/>`;
}

function heroSwing() {
  // Hero hanging from a noodle web held overhead. Pivot is the top center (150, 0).
  return S(300, 560, `
    <path d="M150 0 Q160 120 150 230" fill="none" stroke="#ffd23f" stroke-width="22"/>
    <path d="M150 0 Q160 120 150 230" fill="none" stroke="#ffe98a" stroke-width="8" stroke-dasharray="6 18"/>
    <path d="M150 226 L118 300" fill="none" stroke-width="30"/>
    <path d="M150 226 L118 300" fill="none" stroke="${HERO_SUIT}" stroke-width="16"/>
    <circle cx="150" cy="226" r="18" fill="${HERO_SUIT}"/>
    <path d="M116 330 Q100 420 130 470 L110 530" fill="none" stroke-width="32"/>
    <path d="M116 330 Q100 420 130 470 L110 530" fill="none" stroke="${HERO_SUIT}" stroke-width="18"/>
    <path d="M160 430 L210 500 L240 470" fill="none" stroke-width="32"/>
    <path d="M160 430 L210 500 L240 470" fill="none" stroke="${HERO_SUIT}" stroke-width="18"/>
    <ellipse cx="140" cy="390" rx="54" ry="74" fill="${HERO_SUIT}"/>
    <path d="M110 360 L170 420 M170 360 L110 420" stroke="#ffd23f" stroke-width="6"/>
    <path d="M176 360 Q230 380 236 330" fill="none" stroke-width="28"/>
    <path d="M176 360 Q230 380 236 330" fill="none" stroke="${HERO_SUIT}" stroke-width="14"/>
    ${heroHead(122, 290)}
  `);
}

function heroFlail() {
  // Falling, arms and legs everywhere.
  return S(320, 360, `
    <path d="M160 180 L60 120" stroke-width="30"/><path d="M160 180 L60 120" stroke="${HERO_SUIT}" stroke-width="16"/>
    <path d="M160 180 L270 110" stroke-width="30"/><path d="M160 180 L270 110" stroke="${HERO_SUIT}" stroke-width="16"/>
    <path d="M150 250 L90 340" stroke-width="30"/><path d="M150 250 L90 340" stroke="${HERO_SUIT}" stroke-width="16"/>
    <path d="M170 250 L250 330" stroke-width="30"/><path d="M170 250 L250 330" stroke="${HERO_SUIT}" stroke-width="16"/>
    <ellipse cx="160" cy="220" rx="56" ry="64" fill="${HERO_SUIT}"/>
    <path d="M130 200 L190 250 M190 200 L130 250" stroke="#ffd23f" stroke-width="6"/>
    ${heroHead(160, 110)}
    <path d="M300 40 l10 -24 M290 20 l-4 -20 M20 60 l-14 -16" stroke-width="6"/>
  `);
}

function legsUp(x, y) {
  return `
    <path d="M${x - 20} ${y} L${x - 40} ${y - 110}" stroke-width="32"/>
    <path d="M${x - 20} ${y} L${x - 40} ${y - 110}" stroke="${HERO_SUIT}" stroke-width="18"/>
    <path d="M${x + 20} ${y} L${x + 50} ${y - 100}" stroke-width="32"/>
    <path d="M${x + 20} ${y} L${x + 50} ${y - 100}" stroke="${HERO_SUIT}" stroke-width="18"/>
    <ellipse cx="${x - 44}" cy="${y - 122}" rx="22" ry="14" fill="${INK}"/>
    <ellipse cx="${x + 54}" cy="${y - 112}" rx="22" ry="14" fill="${INK}"/>`;
}

function landTrash() {
  return S(420, 420, `
    ${legsUp(210, 200)}
    <path d="M90 190 L120 410 L300 410 L330 190 Z" fill="#9aa6b2"/>
    <path d="M150 210 L160 400 M210 210 L210 400 M270 210 L260 400" stroke-width="6"/>
    <rect x="76" y="176" width="268" height="30" rx="10" fill="#b9c3cc"/>
    <path d="M330 120 Q380 60 400 120 Q360 140 330 120Z" fill="#b9c3cc"/>
    <path d="M60 150 q10 -20 20 0 M350 170 q10 -20 20 0" fill="none" stroke-width="5"/>
    <path d="M120 190 q30 -40 60 -6 q30 -30 60 0" fill="#a3d977" stroke-width="5"/>
  `);
}
function landMud() {
  return S(460, 360, `
    ${legsUp(230, 260)}
    <ellipse cx="230" cy="290" rx="210" ry="60" fill="#7a4a21"/>
    <ellipse cx="230" cy="280" rx="150" ry="30" fill="#93602f" stroke-width="5"/>
    <circle cx="70" cy="210" r="16" fill="#7a4a21"/><circle cx="390" cy="200" r="12" fill="#7a4a21"/>
    <circle cx="120" cy="170" r="10" fill="#7a4a21"/><circle cx="350" cy="150" r="9" fill="#7a4a21"/>
  `);
}
function landPizza() {
  return S(460, 380, `
    ${legsUp(230, 220)}
    <path d="M40 220 L420 220 L440 330 L20 330 Z" fill="#e7c08a"/>
    <path d="M40 220 L80 120 L380 120 L420 220" fill="#f2d3a2"/>
    <text x="230" y="300" text-anchor="middle" font-family="Arial Black,Arial" font-weight="900" font-size="54" fill="#e8453c" stroke-width="4">PIZZA</text>
    <circle cx="110" cy="200" r="18" fill="#e8453c" stroke-width="5"/><circle cx="340" cy="190" r="16" fill="#e8453c" stroke-width="5"/>
  `);
}
function landHay() {
  return S(460, 380, `
    ${legsUp(230, 200)}
    <path d="M30 360 Q40 170 230 160 Q420 170 430 360 Z" fill="#ffd23f"/>
    <path d="M90 350 L110 220 M160 350 L170 190 M230 350 L230 180 M300 350 L290 190 M370 350 L350 220" stroke="#d9a50f" stroke-width="7"/>
    <path d="M60 170 l-30 -20 M400 170 l30 -30 M120 150 l-10 -30" stroke="#d9a50f" stroke-width="8"/>
  `);
}

function sensei(mood) {
  // mood: "grump" or "ouch"
  const brows = mood === "ouch"
    ? `<path d="M130 160 L180 176 M290 176 L240 160" stroke-width="14"/>`
    : `<path d="M126 150 L184 180 M296 180 L238 150" stroke="#e5e5e5" stroke-width="22"/><path d="M126 150 L184 180 M296 180 L238 150" stroke="${INK}" stroke-width="6" opacity=".0"/>`;
  const eyes = mood === "ouch"
    ? `<path d="M150 196 l24 12 l-24 12 M270 196 l-24 12 l24 12" fill="none" stroke-width="7"/>`
    : `<circle cx="168" cy="204" r="10" fill="${INK}" stroke="none"/><circle cx="252" cy="204" r="10" fill="${INK}" stroke="none"/>`;
  const mouth = mood === "ouch" ? `<ellipse cx="210" cy="292" rx="26" ry="20" fill="#7a1f1f"/>` : `<path d="M180 300 Q210 284 240 300" fill="none" stroke-width="7"/>`;
  return S(420, 520, `
    <ellipse cx="130" cy="500" rx="54" ry="18" fill="${SKIN}"/>
    <ellipse cx="290" cy="500" rx="54" ry="18" fill="${SKIN}"/>
    <path d="M60 330 Q40 220 120 210 L300 210 Q380 220 360 330 Q370 470 300 490 L120 490 Q50 470 60 330Z" fill="#fff"/>
    <path d="M60 330 Q10 380 40 420" fill="none" stroke-width="40"/><path d="M60 330 Q10 380 40 420" fill="none" stroke="#fff" stroke-width="24"/>
    <path d="M360 330 Q410 380 380 420" fill="none" stroke-width="40"/><path d="M360 330 Q410 380 380 420" fill="none" stroke="#fff" stroke-width="24"/>
    <circle cx="40" cy="428" r="26" fill="${SKIN}"/><circle cx="380" cy="428" r="26" fill="${SKIN}"/>
    <rect x="56" y="400" width="308" height="34" rx="8" fill="${INK}"/>
    <path d="M200 434 L180 480 M220 434 L240 480" stroke-width="16"/>
    <circle cx="210" cy="220" r="118" fill="${SKIN}"/>
    <ellipse cx="96" cy="230" rx="16" ry="26" fill="${SKIN}"/><ellipse cx="324" cy="230" rx="16" ry="26" fill="${SKIN}"/>
    ${brows}${eyes}
    <ellipse cx="210" cy="244" rx="20" ry="16" fill="#f0a582"/>
    ${mouth}
    <path d="M140 284 Q176 256 210 274 Q244 256 280 284 Q250 300 210 288 Q170 300 140 284Z" fill="#e5e5e5"/>
    <path d="M70 200 Q76 120 120 112" fill="none" stroke="#e5e5e5" stroke-width="20"/>
    <path d="M350 200 Q344 120 300 112" fill="none" stroke="#e5e5e5" stroke-width="20"/>
  `);
}

function senseiFall() {
  return S(480, 400, `
    <path d="M120 250 L40 120" stroke-width="40"/><path d="M120 250 L40 120" stroke="#fff" stroke-width="24"/>
    <path d="M360 250 L440 120" stroke-width="40"/><path d="M360 250 L440 120" stroke="#fff" stroke-width="24"/>
    <ellipse cx="36" cy="104" rx="30" ry="20" fill="${SKIN}"/><ellipse cx="444" cy="104" rx="30" ry="20" fill="${SKIN}"/>
    <ellipse cx="240" cy="300" rx="170" ry="96" fill="#fff"/>
    <rect x="80" y="300" width="320" height="30" rx="8" fill="${INK}"/>
    <circle cx="240" cy="170" r="104" fill="${SKIN}"/>
    <path d="M190 160 m-20 0 a20 20 0 1 0 40 0 a12 12 0 1 0 -24 0" fill="none" stroke-width="6"/>
    <path d="M290 160 m-20 0 a20 20 0 1 0 40 0 a12 12 0 1 0 -24 0" fill="none" stroke-width="6"/>
    <ellipse cx="240" cy="236" rx="22" ry="18" fill="#7a1f1f"/>
    <path d="M176 220 Q208 200 240 214 Q272 200 304 220" fill="none" stroke="#e5e5e5" stroke-width="16"/>
    <path d="M120 60 l10 -30 l10 30 l30 0 l-24 18 l10 30 l-26 -18 l-26 18 l10 -30 l-24 -18 z" fill="#ffd23f" stroke-width="5"/>
    <path d="M330 40 l8 -22 l8 22 l22 0 l-18 14 l8 22 l-20 -14 l-20 14 l8 -22 l-18 -14 z" fill="#ffd23f" stroke-width="5"/>
  `);
}

function hat() {
  return S(300, 130, `
    <path d="M10 110 L150 14 L290 110 Q150 132 10 110Z" fill="#e9c46a"/>
    <path d="M60 104 L150 22 L240 104" fill="none" stroke-width="5"/>
    <rect x="128" y="6" width="44" height="22" rx="10" fill="#e8453c"/>
  `);
}

function goal() {
  let net = "";
  for (let x = 60; x <= 940; x += 40) net += `<path d="M${x} 60 L${x} 400" stroke="#ffffff" stroke-width="3" opacity=".8"/>`;
  for (let y = 80; y <= 400; y += 40) net += `<path d="M40 ${y} L960 ${y}" stroke="#ffffff" stroke-width="3" opacity=".8"/>`;
  return S(1000, 420, `
    <rect x="40" y="40" width="920" height="370" fill="#2c6b3a" stroke="none" opacity=".35"/>
    ${net}
    <path d="M30 410 L30 30 L970 30 L970 410" fill="none" stroke="${INK}" stroke-width="34"/>
    <path d="M30 410 L30 30 L970 30 L970 410" fill="none" stroke="#fff" stroke-width="18"/>
  `);
}

function ball() {
  return S(120, 120, `
    <circle cx="60" cy="60" r="52" fill="#fff"/>
    <path d="M60 40 L79 54 L72 76 L48 76 L41 54 Z" fill="${INK}" stroke-width="4"/>
    <path d="M60 40 L60 12 M79 54 L106 46 M72 76 L88 100 M48 76 L32 100 M41 54 L14 46" stroke-width="5"/>
  `);
}

function keeper() {
  // A penguin goalkeeper in big gloves.
  return S(300, 340, `
    <ellipse cx="150" cy="200" rx="100" ry="124" fill="#22303f"/>
    <ellipse cx="150" cy="222" rx="66" ry="92" fill="#fff"/>
    <circle cx="120" cy="132" r="12" fill="#fff" stroke-width="5"/><circle cx="180" cy="132" r="12" fill="#fff" stroke-width="5"/>
    <circle cx="122" cy="134" r="5" fill="${INK}" stroke="none"/><circle cx="178" cy="134" r="5" fill="${INK}" stroke="none"/>
    <path d="M128 160 L150 186 L172 160 Z" fill="#f58a1f"/>
    <path d="M58 180 L16 110" stroke-width="30"/><path d="M58 180 L16 110" stroke="#22303f" stroke-width="16"/>
    <path d="M242 180 L284 110" stroke-width="30"/><path d="M242 180 L284 110" stroke="#22303f" stroke-width="16"/>
    <circle cx="18" cy="96" r="28" fill="#ffd23f"/><circle cx="282" cy="96" r="28" fill="#ffd23f"/>
    <ellipse cx="110" cy="326" rx="34" ry="12" fill="#f58a1f"/><ellipse cx="190" cy="326" rx="34" ry="12" fill="#f58a1f"/>
    <rect x="90" y="226" width="120" height="40" rx="12" fill="#e8453c"/>
    <text x="150" y="258" text-anchor="middle" font-family="Arial Black,Arial" font-size="30" fill="#fff" stroke="none">1</text>
  `);
}

function board(part) {
  // part: whole, left, right
  const grain = `<path d="M30 80 Q90 100 150 70 Q210 40 270 80 M30 180 Q100 160 150 190 Q220 220 270 180 M30 280 Q80 300 150 270 Q220 240 270 290" fill="none" stroke="#b07a3c" stroke-width="6"/>`;
  if (part === "whole") return S(300, 360, `<rect x="16" y="16" width="268" height="328" rx="14" fill="#e0a95f"/>${grain}`);
  const jag = "L150 16 L134 70 L166 120 L132 180 L168 240 L136 300 L150 344";
  if (part === "left") return S(300, 360, `<path d="M30 16 ${jag} L30 344 Q16 344 16 330 L16 30 Q16 16 30 16Z" fill="#e0a95f"/><path d="M30 80 Q90 100 140 74 M30 180 Q100 160 140 186 M30 280 Q80 300 140 274" fill="none" stroke="#b07a3c" stroke-width="6"/>`);
  return S(300, 360, `<path d="M270 16 ${jag} L270 344 Q284 344 284 330 L284 30 Q284 16 270 16Z" fill="#e0a95f"/><path d="M160 72 Q210 40 270 80 M160 190 Q220 220 270 180 M160 270 Q220 240 270 290" fill="none" stroke="#b07a3c" stroke-width="6"/>`);
}

function holder() {
  // Two gloved hands holding a board from the sides.
  return S(380, 200, `
    <rect x="4" y="60" width="70" height="90" rx="30" fill="#e8453c"/>
    <rect x="306" y="60" width="70" height="90" rx="30" fill="#e8453c"/>
  `);
}

function bat() {
  return S(360, 80, `<path d="M20 40 Q20 26 40 28 L330 18 Q350 20 350 40 Q350 60 330 62 L40 52 Q20 54 20 40Z" fill="#c98b4a"/><rect x="14" y="26" width="70" height="28" rx="10" fill="${INK}"/>`);
}

function baseball() {
  return S(80, 80, `<circle cx="40" cy="40" r="32" fill="#fff"/><path d="M20 18 Q34 40 20 62 M60 18 Q46 40 60 62" fill="none" stroke="#e8453c" stroke-width="4"/>`);
}

function pitcher() {
  // A friendly pitching robot.
  return S(260, 320, `
    <rect x="60" y="120" width="140" height="150" rx="20" fill="#9fb4c7"/>
    <rect x="76" y="20" width="108" height="90" rx="20" fill="#c5d3e0"/>
    <circle cx="110" cy="64" r="14" fill="#ffd23f"/><circle cx="150" cy="64" r="14" fill="#ffd23f"/>
    <path d="M130 20 L130 0" stroke-width="6"/><circle cx="130" cy="0" r="8" fill="#e8453c"/>
    <path d="M60 170 L10 140" stroke-width="20"/><path d="M200 170 L240 210" stroke-width="20"/>
    <rect x="80" y="270" width="30" height="44" fill="#9fb4c7"/><rect x="150" y="270" width="30" height="44" fill="#9fb4c7"/>
    <rect x="90" y="160" width="80" height="60" rx="8" fill="#e8453c"/>
  `);
}

function star() {
  return S(140, 140, `<path d="M70 10 L88 50 L132 54 L98 84 L108 128 L70 106 L32 128 L42 84 L8 54 L52 50 Z" fill="#ffd23f"/>`);
}
function starEmpty() {
  return S(140, 140, `<path d="M70 10 L88 50 L132 54 L98 84 L108 128 L70 106 L32 128 L42 84 L8 54 L52 50 Z" fill="#8a96a8" opacity=".7"/>`);
}
function coin() {
  return S(90, 90, `<circle cx="45" cy="45" r="38" fill="#ffd23f"/><circle cx="45" cy="45" r="24" fill="none" stroke="#d9a50f" stroke-width="6"/>`);
}
function firework(color) {
  let rays = "";
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const x1 = 150 + Math.cos(a) * 40, y1 = 150 + Math.sin(a) * 40;
    const x2 = 150 + Math.cos(a) * 130, y2 = 150 + Math.sin(a) * 130;
    rays += `<path d="M${x1.toFixed(0)} ${y1.toFixed(0)} L${x2.toFixed(0)} ${y2.toFixed(0)}" stroke="${color}" stroke-width="14"/><circle cx="${x2.toFixed(0)}" cy="${y2.toFixed(0)}" r="10" fill="#fff" stroke-width="4"/>`;
  }
  return S(300, 300, rays);
}
function cannon() {
  return S(320, 240, `
    <path d="M40 200 L250 40 L300 100 L110 230 Z" fill="#e8453c"/>
    <path d="M100 160 L200 90 M140 190 L240 120" stroke="#ffd23f" stroke-width="10"/>
    <circle cx="90" cy="206" r="30" fill="#4a5563"/>
  `);
}
function burst(color) {
  return S(520, 360, `<path d="M260 10 L300 110 L400 40 L360 150 L510 160 L380 220 L470 330 L330 270 L270 350 L230 270 L90 330 L170 220 L10 170 L160 140 L110 30 L220 110 Z" fill="${color}"/>`);
}

function tileShape(w, h, color) {
  return S(w, h, `<rect x="8" y="14" width="${w - 16}" height="${h - 22}" rx="28" fill="${INK}"/><rect x="8" y="6" width="${w - 16}" height="${h - 22}" rx="28" fill="${color}"/>`);
}
function badge(color) {
  return S(100, 100, `<circle cx="50" cy="50" r="40" fill="${color}"/>`);
}
function card(w, h) {
  return S(w, h, `<rect x="8" y="16" width="${w - 16}" height="${h - 24}" rx="34" fill="${INK}"/><rect x="8" y="8" width="${w - 16}" height="${h - 24}" rx="34" fill="#fff8e7"/>`);
}

// ----- backgrounds 1920x1080 -----
const BG = (body) => `<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080">${body}</svg>`;

function crowd(y0, rows) {
  const cols = ["#e8453c", "#ffd23f", "#4cc3ff", "#f58a1f", "#ffffff", "#8be07f", "#b48cff"];
  let s = "";
  let k = 0;
  for (let r = 0; r < rows; r++) {
    for (let x = 20 + (r % 2) * 30; x < 1920; x += 60) {
      const c = cols[(k++ * 7 + r * 3) % cols.length];
      s += `<circle cx="${x}" cy="${y0 + r * 52}" r="20" fill="${c}" stroke="${INK}" stroke-width="5"/><rect x="${x - 22}" y="${y0 + r * 52 + 16}" width="44" height="26" rx="10" fill="${c}" stroke="${INK}" stroke-width="5"/>`;
    }
  }
  return s;
}

function bgSoccer() {
  let stripes = "";
  for (let i = 0; i < 8; i++) stripes += `<rect x="0" y="${600 + i * 60}" width="1920" height="60" fill="${i % 2 ? "#3daa4a" : "#4bbd57"}"/>`;
  return BG(`
    <rect width="1920" height="1080" fill="#4cc3ff"/>
    <rect y="140" width="1920" height="300" fill="#2b3a55"/>
    ${crowd(180, 5)}
    <rect y="430" width="1920" height="40" fill="#e8453c" stroke="${INK}" stroke-width="8"/>
    <rect y="470" width="1920" height="140" fill="#3daa4a"/>
    ${stripes}
    <path d="M0 600 L1920 600" stroke="#fff" stroke-width="10"/>
    <ellipse cx="960" cy="1010" rx="18" ry="10" fill="#fff"/>
  `);
}

function bgDojo() {
  let planks = "";
  for (let i = 0; i < 16; i++) planks += `<rect x="${i * 120}" y="700" width="120" height="380" fill="${i % 2 ? "#d9a066" : "#e5b07a"}" stroke="#b07a3c" stroke-width="4"/>`;
  let panels = "";
  for (let i = 0; i < 8; i++) panels += `<rect x="${i * 240 + 10}" y="60" width="220" height="560" fill="#fff8e7" stroke="#7a4a21" stroke-width="10"/><path d="M${i * 240 + 120} 60 L${i * 240 + 120} 620 M${i * 240 + 10} 340 L${i * 240 + 230} 340" stroke="#7a4a21" stroke-width="6"/>`;
  return BG(`
    <rect width="1920" height="1080" fill="#7a4a21"/>
    ${panels}
    <rect y="620" width="1920" height="80" fill="#5a3418"/>
    ${planks}
    <rect x="660" y="90" width="600" height="120" rx="12" fill="#e8453c" stroke="${INK}" stroke-width="8"/>
    <circle cx="960" cy="150" r="40" fill="#fff" stroke="${INK}" stroke-width="6"/>
  `);
}

function bgBaseball() {
  return BG(`
    <rect width="1920" height="1080" fill="#4cc3ff"/>
    <rect y="120" width="1920" height="240" fill="#2b3a55"/>
    ${crowd(150, 4)}
    <rect y="350" width="1920" height="40" fill="#1e5bd8" stroke="${INK}" stroke-width="8"/>
    <rect y="390" width="1920" height="690" fill="#3daa4a"/>
    <path d="M960 1180 L260 640 L960 420 L1660 640 Z" fill="#d9a066" stroke="${INK}" stroke-width="8"/>
    <path d="M960 1080 L460 700 L960 520 L1460 700 Z" fill="#3daa4a" stroke="${INK}" stroke-width="8"/>
    <rect x="940" y="590" width="40" height="40" fill="#fff" stroke="${INK}" stroke-width="6" transform="rotate(45 960 610)"/>
  `);
}

function bgBoss() {
  let rays = "";
  for (let i = 0; i < 24; i++) {
    const a1 = (i / 24) * Math.PI * 2, a2 = ((i + 0.5) / 24) * Math.PI * 2;
    rays += `<path d="M960 540 L${960 + Math.cos(a1) * 2200} ${540 + Math.sin(a1) * 2200} L${960 + Math.cos(a2) * 2200} ${540 + Math.sin(a2) * 2200} Z" fill="#a2241d"/>`;
  }
  return BG(`<rect width="1920" height="1080" fill="#e8453c"/>${rays}<rect y="760" width="1920" height="320" fill="#5a3418"/><path d="M0 760 L1920 760" stroke="${INK}" stroke-width="10"/>`);
}

function bgMenu() {
  let dots = "";
  for (let y = 40; y < 1080; y += 80) for (let x = (y / 80) % 2 ? 40 : 80; x < 1920; x += 80) dots += `<circle cx="${x}" cy="${y}" r="6" fill="#2a6ae8"/>`;
  return BG(`<rect width="1920" height="1080" fill="#1e5bd8"/>${dots}`);
}


function hoop() {
  let net = "";
  for (let i = 0; i < 6; i++) net += `<path d="M${70 + i * 26} 250 L${92 + i * 18} 360" stroke="#fff" stroke-width="5"/>`;
  return S(320, 380, `
    <rect x="20" y="20" width="280" height="200" rx="10" fill="#fff"/>
    <rect x="100" y="90" width="120" height="90" fill="none" stroke="#e8453c" stroke-width="10"/>
    ${net}
    <path d="M92 360 L228 360" stroke="#fff" stroke-width="5"/>
    <ellipse cx="160" cy="250" rx="100" ry="18" fill="none" stroke="${INK}" stroke-width="18"/>
    <ellipse cx="160" cy="250" rx="100" ry="18" fill="none" stroke="#f58a1f" stroke-width="10"/>
  `);
}
function basketball() {
  return S(110, 110, `<circle cx="55" cy="55" r="46" fill="#f58a1f"/><path d="M9 55 L101 55 M55 9 L55 101 M22 22 Q55 55 22 88 M88 22 Q55 55 88 88" fill="none" stroke-width="5"/>`);
}
function kart(driver) {
  const head = driver === "kid"
    ? `<circle cx="150" cy="70" r="46" fill="${SKIN}"/><path d="M104 66 Q110 20 150 22 Q194 22 196 66 Z" fill="#e8453c"/><rect x="100" y="56" width="100" height="16" rx="6" fill="#bdf3ff"/>`
    : `<ellipse cx="150" cy="76" rx="50" ry="54" fill="#22303f"/><ellipse cx="150" cy="92" rx="32" ry="34" fill="#fff"/><circle cx="134" cy="66" r="7" fill="#fff" stroke-width="4"/><circle cx="166" cy="66" r="7" fill="#fff" stroke-width="4"/><path d="M140 84 L150 98 L160 84Z" fill="#f58a1f"/>`;
  const body = driver === "kid" ? "#1e5bd8" : "#8a96a8";
  return S(340, 240, `
    ${head}
    <path d="M30 150 L80 110 L270 110 L320 150 L320 190 L30 190 Z" fill="${body}"/>
    <rect x="250" y="80" width="20" height="40" fill="#e5e5e5"/>
    <circle cx="80" cy="196" r="34" fill="#22303f"/><circle cx="80" cy="196" r="12" fill="#e5e5e5"/>
    <circle cx="270" cy="196" r="34" fill="#22303f"/><circle cx="270" cy="196" r="12" fill="#e5e5e5"/>
    <text x="175" y="170" text-anchor="middle" font-family="Arial Black,Arial" font-size="40" fill="#fff" stroke="none">${driver === "kid" ? "1" : "2"}</text>
  `);
}
function bgGym() {
  let planks = "";
  for (let i = 0; i < 24; i++) planks += `<rect x="${i * 80}" y="640" width="80" height="440" fill="${i % 2 ? "#e0a95f" : "#e9b874"}"/>`;
  return BG(`
    <rect width="1920" height="1080" fill="#3c4f73"/>
    <rect y="80" width="1920" height="40" fill="#ffd23f"/>
    <rect y="560" width="1920" height="80" fill="#2b3a55"/>
    ${planks}
    <path d="M0 640 L1920 640" stroke="${INK}" stroke-width="8"/>
    <ellipse cx="1380" cy="1000" rx="420" ry="90" fill="none" stroke="#fff" stroke-width="10"/>
  `);
}
function bgTrack() {
  let curb = "";
  for (let x = 0; x < 1920; x += 80) curb += `<rect x="${x}" y="600" width="40" height="30" fill="#e8453c"/><rect x="${x + 40}" y="600" width="40" height="30" fill="#fff"/><rect x="${x}" y="1040" width="40" height="30" fill="#fff"/><rect x="${x + 40}" y="1040" width="40" height="30" fill="#e8453c"/>`;
  let trees = "";
  for (let x = 60; x < 1920; x += 220) trees += `<circle cx="${x}" cy="470" r="70" fill="#3daa4a" stroke="${INK}" stroke-width="8"/><rect x="${x - 12}" y="530" width="24" height="60" fill="#7a4a21" stroke="${INK}" stroke-width="6"/>`;
  return BG(`
    <rect width="1920" height="1080" fill="#4cc3ff"/>
    <ellipse cx="300" cy="200" rx="160" ry="60" fill="#fff"/><ellipse cx="1500" cy="160" rx="200" ry="70" fill="#fff"/>
    <rect y="380" width="1920" height="220" fill="#8be07f"/>
    ${trees}
    <rect y="630" width="1920" height="410" fill="#5d6670"/>
    <path d="M0 835 L1920 835" stroke="#fff" stroke-width="10" stroke-dasharray="80 60"/>
    ${curb}
  `);
}

function dodgeball() {
  return S(110, 110, `<circle cx="55" cy="55" r="46" fill="#e8453c"/><path d="M30 34 Q46 22 62 26" fill="none" stroke="#ffffff" stroke-width="8" opacity=".7"/>`);
}
function bgSumo() {
  return BG(`
    <rect width="1920" height="1080" fill="#7a4a21"/>
    <rect y="0" width="1920" height="300" fill="#5a3418"/>
    <path d="M200 0 L200 120 Q960 220 1720 120 L1720 0" fill="#e8453c" stroke="${INK}" stroke-width="10"/>
    <path d="M200 120 L230 300 M1720 120 L1690 300" stroke="#ffd23f" stroke-width="14"/>
    <ellipse cx="960" cy="760" rx="900" ry="300" fill="#e0c088" stroke="${INK}" stroke-width="10"/>
    <ellipse cx="960" cy="740" rx="700" ry="220" fill="none" stroke="#fff8e7" stroke-width="18"/>
    <path d="M900 700 L900 780 M1020 700 L1020 780" stroke="#fff8e7" stroke-width="12"/>
  `);
}
function bgCourt() {
  return BG(`
    <rect width="1920" height="1080" fill="#4cc3ff"/>
    <rect y="200" width="1920" height="380" fill="#ffd23f"/>
    <rect y="580" width="1920" height="500" fill="#1e5bd8"/>
    <path d="M960 580 L960 1080" stroke="#fff" stroke-width="12"/>
    <path d="M0 580 L1920 580" stroke="${INK}" stroke-width="10"/>
    <circle cx="960" cy="830" r="140" fill="none" stroke="#fff" stroke-width="10"/>
  `);
}

const ASSETS = {
  dodgeball: [110, 110, dodgeball],
  bg_sumo: [1920, 1080, bgSumo],
  bg_court: [1920, 1080, bgCourt],
  hoop: [320, 380, hoop],
  basketball: [110, 110, basketball],
  kart_kid: [340, 240, () => kart("kid")],
  kart_rival: [340, 240, () => kart("rival")],
  bg_gym: [1920, 1080, bgGym],
  bg_track: [1920, 1080, bgTrack],
  kid_yellow: [300, 420, () => kid("yellow")],
  kid_orange: [300, 420, () => kid("orange")],
  kid_green: [300, 420, () => kid("green")],
  kid_bluestripe: [300, 420, () => kid("bluestripe")],
  kid_blue: [300, 420, () => kid("blue")],
  hero_swing: [300, 560, heroSwing],
  hero_flail: [320, 360, heroFlail],
  land_0: [420, 420, landTrash],
  land_1: [460, 360, landMud],
  land_2: [460, 380, landPizza],
  land_3: [460, 380, landHay],
  sensei: [420, 520, () => sensei("grump")],
  sensei_ouch: [420, 520, () => sensei("ouch")],
  sensei_fall: [480, 400, senseiFall],
  hat: [300, 130, hat],
  goal: [1000, 420, goal],
  ball: [120, 120, ball],
  keeper: [300, 340, keeper],
  board: [300, 360, () => board("whole")],
  board_l: [300, 360, () => board("left")],
  board_r: [300, 360, () => board("right")],
  holder: [380, 200, holder],
  bat: [360, 80, bat],
  baseball: [80, 80, baseball],
  pitcher: [260, 320, pitcher],
  star: [140, 140, star],
  star_empty: [140, 140, starEmpty],
  coin: [90, 90, coin],
  fw_0: [300, 300, () => firework("#ffd23f")],
  fw_1: [300, 300, () => firework("#e8453c")],
  fw_2: [300, 300, () => firework("#4cc3ff")],
  cannon: [320, 240, cannon],
  burst_y: [520, 360, () => burst("#ffd23f")],
  burst_r: [520, 360, () => burst("#e8453c")],
  tile_0: [420, 180, () => tileShape(420, 180, "#4cc3ff")],
  tile_1: [420, 180, () => tileShape(420, 180, "#f58a1f")],
  tile_2: [420, 180, () => tileShape(420, 180, "#8be07f")],
  tile_3: [420, 180, () => tileShape(420, 180, "#ffd23f")],
  tile_ok: [420, 180, () => tileShape(420, 180, "#3ddc5a")],
  tile_bad: [420, 180, () => tileShape(420, 180, "#ff6b61")],
  badge: [100, 100, () => badge("#ffffff")],
  card: [1200, 220, () => card(1200, 220)],
  card_big: [1500, 560, () => card(1500, 560)],
  bg_soccer: [1920, 1080, bgSoccer],
  bg_dojo: [1920, 1080, bgDojo],
  bg_baseball: [1920, 1080, bgBaseball],
  bg_boss: [1920, 1080, bgBoss],
  bg_menu: [1920, 1080, bgMenu],
};

const only = process.argv.slice(2);
for (const [name, [w, h, draw]] of Object.entries(ASSETS)) {
  if (only.length && !only.includes(name)) continue;
  const html = path.join(tmpDir, `${name}.html`);
  fs.writeFileSync(html, `<!doctype html><html><body style="margin:0;background:transparent;overflow:hidden">${draw()}</body></html>`);
  const png = path.join(outDir, `${name}.png`);
  const r = spawnSync(EDGE, [
    "--headless", "--disable-gpu", "--hide-scrollbars", "--default-background-color=00000000",
    `--window-size=${w},${h}`, `--screenshot=${png}`, `file:///${html.replace(/\\/g, "/")}`,
  ], { encoding: "utf8" });
  if (r.status !== 0 || !fs.existsSync(png)) console.error(`failed ${name}`, r.stderr);
  else console.log(`${name}.png ${fs.statSync(png).size}`);
}
