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

// Sticker look: glossy shine from the top left, a white sticker edge and a soft shadow.
let fid = 0;
// tight: no padding, for UI shapes (tiles, cards) whose visible size must match their box.
const S = (w, h, body, { sticker = true, tight = false } = {}) => {
  const id = `st${fid++}`;
  const pad = tight ? 0 : Math.round(Math.max(w, h) * 0.06) + 8;
  const filter = sticker
    ? `<defs><filter id="${id}" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB">
        <feGaussianBlur in="SourceAlpha" stdDeviation="${Math.max(4, Math.round(Math.max(w, h) / 60))}" result="blur"/>
        <feSpecularLighting in="blur" surfaceScale="5" specularConstant="0.9" specularExponent="22" lighting-color="#ffffff" result="spec">
          <fePointLight x="${-w}" y="${-h * 1.2}" z="${Math.max(w, h) * 1.6}"/>
        </feSpecularLighting>
        <feComposite in="spec" in2="SourceAlpha" operator="in" result="specIn"/>
        <feComposite in="SourceGraphic" in2="specIn" operator="arithmetic" k1="0" k2="1" k3="0.55" k4="0" result="lit"/>
        <feMorphology in="SourceAlpha" operator="dilate" radius="${tight ? 4 : Math.max(5, Math.round(Math.max(w, h) / 70))}" result="fat"/>
        <feFlood flood-color="#ffffff"/>
        <feComposite in2="fat" operator="in" result="edge"/>
        <feGaussianBlur in="fat" stdDeviation="6" result="sblur"/>
        <feOffset in="sblur" dx="0" dy="${tight ? 3 : Math.max(5, Math.round(h / 50))}" result="soff"/>
        <feFlood flood-color="#14213d" flood-opacity="0.38"/>
        <feComposite in2="soff" operator="in" result="shadow"/>
        <feMerge><feMergeNode in="shadow"/><feMergeNode in="edge"/><feMergeNode in="lit"/></feMerge>
      </filter></defs>`
    : "";
  // Soft per-shape shading: a dark inner edge bottom-right and a light one top-left.
  const sh = `sh${id}`;
  const k = Math.max(4, Math.round(Math.max(w, h) / 70));
  const shade = `<defs><filter id="${sh}" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB">
      <feComponentTransfer in="SourceAlpha" result="inv"><feFuncA type="table" tableValues="1 0"/></feComponentTransfer>
      <feGaussianBlur in="inv" stdDeviation="${k * 1.6}" result="invb"/>
      <feOffset in="invb" dx="${-k}" dy="${-k * 1.4}" result="o1"/>
      <feFlood flood-color="#14213d" flood-opacity="0.32"/><feComposite in2="o1" operator="in"/><feComposite in2="SourceAlpha" operator="in" result="dark"/>
      <feOffset in="invb" dx="${k}" dy="${k * 1.4}" result="o2"/>
      <feFlood flood-color="#ffffff" flood-opacity="0.55"/><feComposite in2="o2" operator="in"/><feComposite in2="SourceAlpha" operator="in" result="light"/>
      <feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="dark"/><feMergeNode in="light"/></feMerge>
    </filter></defs>`;
  if (sticker) body = body.replace(/<(path|rect|circle|ellipse)([^>]*?)fill="(#[0-9a-fA-F]{3,6})"/g, (m0, tag, mid, col) =>
    col.toLowerCase() === INK ? m0 : `<${tag}${mid}fill="${col}" filter="url(#${sh})"`);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${-pad} ${-pad} ${w + pad * 2} ${h + pad * 2}">${filter}${sticker ? shade : ""}<g ${sticker ? `filter="url(#${id})"` : ""}><g stroke="${INK}" stroke-width="${SW}" stroke-linejoin="round" stroke-linecap="round">${body}</g></g></svg>`;
};

const BELTS = {
  yellow: ["#f7d224", null],
  orange: ["#f58a1f", null],
  green: ["#3daa4a", null],
  bluestripe: ["#3daa4a", "#1e5bd8"],
  blue: ["#1e5bd8", null],
};

function eyes(lx, rx, y, size = 1) {
  const e = (x) => `
    <ellipse cx="${x}" cy="${y}" rx="${15 * size}" ry="${20 * size}" fill="#ffffff" stroke-width="5"/>
    <ellipse cx="${x + 2 * size}" cy="${y + 3 * size}" rx="${10 * size}" ry="${14 * size}" fill="#3a2a1a" stroke="none"/>
    <circle cx="${x + 2 * size}" cy="${y + 4 * size}" r="${5 * size}" fill="${INK}" stroke="none"/>
    <circle cx="${x - 3 * size}" cy="${y - 4 * size}" r="${4.5 * size}" fill="#ffffff" stroke="none"/>
    <circle cx="${x + 6 * size}" cy="${y + 9 * size}" r="${2 * size}" fill="#ffffff" stroke="none"/>`;
  return e(lx) + e(rx);
}

function kid(belt) {
  const [c, stripe] = BELTS[belt];
  return S(300, 420, `
    <!-- headband tails -->
    <path d="M226 96 Q262 92 280 70 M226 104 Q266 116 288 104" fill="none" stroke-width="22"/>
    <path d="M226 96 Q262 92 280 70 M226 104 Q266 116 288 104" fill="none" stroke="#e8453c" stroke-width="12"/>
    <!-- legs -->
    <path d="M104 318 L94 392 L140 392 L150 336 L160 392 L206 392 L196 318 Z" fill="#ffffff"/>
    <ellipse cx="112" cy="398" rx="30" ry="13" fill="${SKIN}"/>
    <ellipse cx="188" cy="398" rx="30" ry="13" fill="${SKIN}"/>
    <!-- gi top -->
    <path d="M96 214 Q150 196 204 214 Q214 270 206 322 L94 322 Q86 270 96 214 Z" fill="#ffffff"/>
    <path d="M124 208 L150 262 L176 208" fill="none" stroke-width="6"/>
    <path d="M150 262 L150 300" fill="none" stroke-width="4"/>
    <!-- belt -->
    <rect x="88" y="290" width="124" height="24" rx="8" fill="${c}"/>
    ${stripe ? `<rect x="108" y="290" width="14" height="24" fill="${stripe}" stroke-width="4"/>` : ""}
    <path d="M150 312 L138 350 M150 312 L164 348" stroke-width="20"/>
    <path d="M150 312 L138 350 M150 312 L164 348" stroke="${c}" stroke-width="10"/>
    <rect x="138" y="292" width="24" height="20" rx="6" fill="${c}"/>
    <!-- arms in guard, fists up -->
    <path d="M102 226 Q60 256 84 290" fill="none" stroke-width="36"/>
    <path d="M102 226 Q60 256 84 290" fill="none" stroke="#ffffff" stroke-width="22"/>
    <path d="M198 226 Q240 256 216 290" fill="none" stroke-width="36"/>
    <path d="M198 226 Q240 256 216 290" fill="none" stroke="#ffffff" stroke-width="22"/>
    <circle cx="92" cy="286" r="24" fill="${SKIN}"/>
    <circle cx="208" cy="286" r="24" fill="${SKIN}"/>
    <path d="M80 280 L100 280 M196 280 L216 280" stroke-width="4"/>
    <!-- head -->
    <ellipse cx="64" cy="128" rx="14" ry="20" fill="${SKIN}"/>
    <ellipse cx="236" cy="128" rx="14" ry="20" fill="${SKIN}"/>
    <ellipse cx="150" cy="118" rx="88" ry="84" fill="${SKIN}"/>
    <path d="M62 112 Q52 40 104 26 Q112 6 140 16 Q160 0 182 18 Q214 12 222 44 Q252 66 238 112 Q226 78 196 70 Q184 84 160 76 Q140 90 118 78 Q100 92 80 84 Q70 96 62 112 Z" fill="#5a3418"/>
    <path d="M108 34 Q130 26 150 32" fill="none" stroke="#8a5a30" stroke-width="7"/>
    <!-- headband -->
    <path d="M62 98 Q150 66 238 98" fill="none" stroke-width="26"/>
    <path d="M62 98 Q150 66 238 98" fill="none" stroke="#e8453c" stroke-width="16"/>
    <circle cx="150" cy="82" r="11" fill="#ffffff" stroke-width="4"/>
    <!-- face -->
    <path d="M100 112 L132 106 M168 106 L200 112" stroke-width="7"/>
    ${eyes(118, 182, 134)}
    <ellipse cx="96" cy="160" rx="13" ry="8" fill="#ff8f8f" stroke="none" opacity=".65"/>
    <ellipse cx="204" cy="160" rx="13" ry="8" fill="#ff8f8f" stroke="none" opacity=".65"/>
    <path d="M124 166 Q150 196 178 166 Z" fill="#7a1f1f" stroke-width="6"/>
    <path d="M132 168 L170 168 L168 174 L134 174 Z" fill="#ffffff" stroke="none"/>
    <path d="M140 182 Q151 188 162 182" fill="none" stroke="#ff7a7a" stroke-width="6"/>
  `);
}

const HERO_SUIT = "#3daa4a";
const GOGGLE = "#f58a1f";
function heroHead(cx, cy) {
  return `
    <circle cx="${cx}" cy="${cy}" r="56" fill="${HERO_SUIT}"/>
    <path d="M${cx - 50} ${cy - 18} Q${cx} ${cy - 40} ${cx + 50} ${cy - 18}" fill="none" stroke-width="6"/>
    <rect x="${cx - 52}" y="${cy - 12}" width="104" height="40" rx="20" fill="${GOGGLE}"/>
    <circle cx="${cx - 24}" cy="${cy + 8}" r="19" fill="#bdf3ff" stroke-width="6"/>
    <circle cx="${cx + 24}" cy="${cy + 8}" r="19" fill="#bdf3ff" stroke-width="6"/>
    <circle cx="${cx - 31}" cy="${cy}" r="5" fill="#ffffff" stroke="none"/>
    <circle cx="${cx + 17}" cy="${cy}" r="5" fill="#ffffff" stroke="none"/>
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
  return goalSvg();
}
function goalSvg() {
  let net = "";
  for (let x = 60; x <= 940; x += 40) net += `<path d="M${x} 60 L${x} 400" stroke="#ffffff" stroke-width="3" opacity=".8"/>`;
  for (let y = 80; y <= 400; y += 40) net += `<path d="M40 ${y} L960 ${y}" stroke="#ffffff" stroke-width="3" opacity=".8"/>`;
  return S(1000, 420, `
    <rect x="40" y="40" width="920" height="370" fill="#2c6b3a" stroke="none" opacity=".35"/>
    ${net}
    <path d="M30 410 L30 30 L970 30 L970 410" fill="none" stroke="${INK}" stroke-width="34"/>
    <path d="M30 410 L30 30 L970 30 L970 410" fill="none" stroke="#fff" stroke-width="18"/>
  `, { sticker: false });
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
  return S(w, h, `<rect x="8" y="14" width="${w - 16}" height="${h - 22}" rx="28" fill="${INK}"/><rect x="8" y="6" width="${w - 16}" height="${h - 22}" rx="28" fill="${color}"/>`, { tight: true });
}
function badge(color) {
  return S(100, 100, `<circle cx="50" cy="50" r="40" fill="${color}"/>`, { tight: true });
}
function card(w, h) {
  return S(w, h, `<rect x="8" y="16" width="${w - 16}" height="${h - 24}" rx="34" fill="${INK}"/><rect x="8" y="8" width="${w - 16}" height="${h - 24}" rx="34" fill="#fff8e7"/>`, { tight: true });
}

// ----- backgrounds 1920x1080 -----
// Backgrounds share gradients, a soft blur for depth and a vignette.
const BG = (body) => `<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f8fe8"/><stop offset="1" stop-color="#9fe2ff"/></linearGradient>
    <linearGradient id="grass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3fae4c"/><stop offset="1" stop-color="#2a8a3a"/></linearGradient>
    <linearGradient id="wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9b77a"/><stop offset="1" stop-color="#c98c4c"/></linearGradient>
    <linearGradient id="dusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a2a6c"/><stop offset="1" stop-color="#3b5bd8"/></linearGradient>
    <radialGradient id="vig" cx="0.5" cy="0.45" r="0.75"><stop offset="0.6" stop-color="#14213d" stop-opacity="0"/><stop offset="1" stop-color="#14213d" stop-opacity="0.45"/></radialGradient>
    <radialGradient id="glow" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#ffffff" stop-opacity="0.55"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></radialGradient>
    <linearGradient id="shine" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity="0.35"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></linearGradient>
    <filter id="far"><feGaussianBlur stdDeviation="2.2"/></filter>
    <filter id="soft"><feGaussianBlur stdDeviation="6"/></filter>
  </defs>
  ${body}
  <rect width="1920" height="1080" fill="url(#vig)"/>
</svg>`;

function crowd(y0, rows, scale = 1) {
  const cols = ["#e8453c", "#ffd23f", "#4cc3ff", "#f58a1f", "#ffffff", "#8be07f", "#b48cff", "#ff7eb6"];
  let s = "";
  let k = 7;
  for (let r = 0; r < rows; r++) {
    const sz = (14 + r * 2.2) * scale;
    const step = sz * 2.5;
    const dark = 0.45 - r * 0.07;
    for (let x = (r % 2) * step / 2 - 10; x < 1940; x += step) {
      k = (k * 31 + 17) % 997;
      const c = cols[k % cols.length];
      const y = y0 + r * sz * 2.3 + (k % 7) - 3;
      const arms = k % 5 === 0 ? `<path d="M${x - sz} ${y + sz} L${x - sz * 1.6} ${y - sz * 0.6} M${x + sz} ${y + sz} L${x + sz * 1.6} ${y - sz * 0.6}" stroke="${c}" stroke-width="${sz * 0.45}" stroke-linecap="round"/>` : "";
      s += `${arms}<rect x="${x - sz * 1.1}" y="${y + sz * 0.7}" width="${sz * 2.2}" height="${sz * 1.6}" rx="${sz * 0.6}" fill="${c}"/><circle cx="${x}" cy="${y}" r="${sz * 0.8}" fill="#f2c39b"/>`;
    }
    s += `<rect x="0" y="${y0 + r * sz * 2.3 - sz}" width="1920" height="${sz * 2.4}" fill="#14213d" opacity="${Math.max(0, dark)}"/>`;
  }
  return `<g filter="url(#far)">${s}</g>`;
}

function lights(x, y) {
  let s = `<rect x="${x - 6}" y="${y}" width="12" height="200" fill="#4a5563"/><rect x="${x - 70}" y="${y - 50}" width="140" height="60" rx="8" fill="#4a5563"/>`;
  for (let i = 0; i < 4; i++) s += `<circle cx="${x - 48 + i * 32}" cy="${y - 20}" r="12" fill="#fffbe0"/>`;
  return s + `<ellipse cx="${x}" cy="${y - 20}" rx="180" ry="90" fill="url(#glow)"/>`;
}

function bgSoccer() {
  let stripes = "";
  for (let i = 0; i < 10; i++) {
    const x0 = i * 192, x1 = x0 + 192;
    stripes += `<path d="M${960 + (x0 - 960) * 0.55} 600 L${960 + (x1 - 960) * 0.55} 600 L${960 + (x1 - 960) * 1.6} 1080 L${960 + (x0 - 960) * 1.6} 1080 Z" fill="#ffffff" opacity="${i % 2 ? 0.06 : 0}"/>`;
  }
  return BG(`
    <rect width="1920" height="1080" fill="url(#sky)"/>
    <ellipse cx="300" cy="90" rx="160" ry="40" fill="#ffffff" opacity=".8"/><ellipse cx="1600" cy="70" rx="200" ry="44" fill="#ffffff" opacity=".7"/>
    ${lights(140, 120)}${lights(1780, 120)}
    <path d="M0 160 L1920 160 L1920 460 L0 460 Z" fill="#22304d"/>
    ${crowd(190, 5)}
    <rect y="420" width="1920" height="48" fill="#e8453c"/>
    <rect y="420" width="640" height="48" fill="#ffd23f"/><rect x="1280" y="420" width="640" height="48" fill="#4cc3ff"/>
    <rect y="420" width="1920" height="20" fill="url(#shine)"/>
    <rect y="468" width="1920" height="612" fill="url(#grass)"/>
    ${stripes}
    <path d="M0 600 L1920 600" stroke="#ffffff" stroke-width="8" opacity=".85"/>
    <ellipse cx="960" cy="1010" rx="22" ry="9" fill="#ffffff"/>
  `);
}

function bgDojo() {
  let planks = "";
  for (let i = -4; i < 20; i++) {
    const xt = 960 + (i * 120 - 960) * 0.8, xb = 960 + (i * 120 - 960) * 1.5;
    planks += `<path d="M${xt} 700 L${xt + 96} 700 L${xb + 180} 1080 L${xb} 1080 Z" fill="${i % 2 ? "#e3ad70" : "#d99d5c"}" stroke="#b07a3c" stroke-width="3"/>`;
  }
  let panels = "";
  for (let i = 0; i < 8; i++) panels += `<rect x="${i * 240 + 10}" y="60" width="220" height="560" fill="#fff3d6"/><path d="M${i * 240 + 120} 60 L${i * 240 + 120} 620 M${i * 240 + 10} 250 L${i * 240 + 230} 250 M${i * 240 + 10} 440 L${i * 240 + 230} 440" stroke="#8a5a30" stroke-width="6"/><rect x="${i * 240 + 10}" y="60" width="220" height="560" fill="none" stroke="#6a3f1c" stroke-width="12"/>`;
  return BG(`
    <rect width="1920" height="1080" fill="#6a3f1c"/>
    ${panels}
    <ellipse cx="960" cy="300" rx="900" ry="320" fill="url(#glow)" opacity=".7"/>
    <rect y="620" width="1920" height="80" fill="#4a2a12"/>
    <rect y="700" width="1920" height="380" fill="url(#wood)"/>
    ${planks}
    <rect y="700" width="1920" height="380" fill="url(#shine)" opacity=".6"/>
    <ellipse cx="960" cy="900" rx="700" ry="120" fill="#ffffff" opacity=".12" filter="url(#soft)"/>
  `);
}

function bgBaseball() {
  return BG(`
    <rect width="1920" height="1080" fill="url(#sky)"/>
    ${lights(200, 110)}${lights(1720, 110)}
    <rect y="140" width="1920" height="220" fill="#22304d"/>
    ${crowd(170, 4)}
    <rect y="350" width="1920" height="44" fill="#1e5bd8"/><rect y="350" width="1920" height="16" fill="url(#shine)"/>
    <rect y="394" width="1920" height="686" fill="url(#grass)"/>
    <path d="M960 1180 L240 650 L960 420 L1680 650 Z" fill="#d9a066"/>
    <path d="M960 1080 L470 712 L960 540 L1450 712 Z" fill="#3aa748"/>
    <path d="M960 1180 L240 650 L960 420 L1680 650 Z" fill="none" stroke="#ffffff" stroke-width="6" opacity=".7"/>
    <circle cx="960" cy="650" r="60" fill="#d9a066"/>
    <rect x="940" y="590" width="40" height="40" fill="#ffffff" transform="rotate(45 960 610)"/>
  `);
}

function bgBoss() {
  let rays = "";
  for (let i = 0; i < 24; i++) {
    const a1 = (i / 24) * Math.PI * 2, a2 = ((i + 0.5) / 24) * Math.PI * 2;
    rays += `<path d="M960 540 L${960 + Math.cos(a1) * 2200} ${540 + Math.sin(a1) * 2200} L${960 + Math.cos(a2) * 2200} ${540 + Math.sin(a2) * 2200} Z" fill="#b3261e" opacity=".75"/>`;
  }
  return BG(`
    <defs><radialGradient id="bossbg" cx=".7" cy=".55" r=".8"><stop offset="0" stop-color="#ff8a5c"/><stop offset=".5" stop-color="#e8453c"/><stop offset="1" stop-color="#7a1414"/></radialGradient></defs>
    <rect width="1920" height="1080" fill="url(#bossbg)"/>${rays}
    <ellipse cx="1450" cy="620" rx="520" ry="420" fill="url(#glow)"/>
    <rect y="780" width="1920" height="300" fill="url(#wood)"/>
    <rect y="780" width="1920" height="300" fill="#14213d" opacity=".35"/>
    <path d="M0 780 L1920 780" stroke="#14213d" stroke-width="10"/>
  `);
}

function bgMenu() {
  let bokeh = "";
  let k = 3;
  for (let i = 0; i < 26; i++) {
    k = (k * 37 + 11) % 1009;
    bokeh += `<circle cx="${(k * 13) % 1920}" cy="${(k * 7) % 1080}" r="${30 + (k % 90)}" fill="#ffffff" opacity="${0.04 + (k % 5) * 0.015}"/>`;
  }
  return BG(`
    <defs><linearGradient id="menubg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2a6ae8"/><stop offset="1" stop-color="#5b2bb8"/></linearGradient></defs>
    <rect width="1920" height="1080" fill="url(#menubg)"/>${bokeh}
  `);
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
  for (let i = -6; i < 30; i++) {
    const xt = 960 + (i * 80 - 960) * 0.9, xb = 960 + (i * 80 - 960) * 1.5;
    planks += `<path d="M${xt} 640 L${xt + 72} 640 L${xb + 120} 1080 L${xb} 1080 Z" fill="${i % 2 ? "#e0a95f" : "#eabb7a"}"/>`;
  }
  let banners = "";
  ["#e8453c", "#ffd23f", "#4cc3ff", "#8be07f", "#f58a1f"].forEach((c, i) => {
    const x = 180 + i * 360;
    banners += `<path d="M${x} 130 L${x + 120} 130 L${x + 120} 300 L${x + 60} 270 L${x} 300 Z" fill="${c}" stroke="${INK}" stroke-width="6"/><circle cx="${x + 60}" cy="190" r="26" fill="#ffffff" opacity=".85"/>`;
  });
  return BG(`
    <defs><linearGradient id="gymwall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b3a5c"/><stop offset="1" stop-color="#4a6290"/></linearGradient></defs>
    <rect width="1920" height="1080" fill="url(#gymwall)"/>
    ${lights(480, 60)}${lights(1440, 60)}
    ${banners}
    <rect y="330" width="1920" height="230" fill="#22304d"/>
    ${crowd(350, 4, 0.9)}
    <rect y="560" width="1920" height="80" fill="#1e5bd8"/><rect y="560" width="1920" height="24" fill="url(#shine)"/>
    <rect y="640" width="1920" height="440" fill="url(#wood)"/>
    ${planks}
    <rect y="640" width="1920" height="440" fill="url(#shine)" opacity=".5"/>
    <path d="M0 640 L1920 640" stroke="${INK}" stroke-width="8"/>
    <ellipse cx="1380" cy="1000" rx="420" ry="90" fill="none" stroke="#fff" stroke-width="10" opacity=".9"/>
  `);
}
function bgTrack() {
  let curb = "";
  for (let x = 0; x < 1920; x += 80) curb += `<rect x="${x}" y="600" width="40" height="30" fill="#e8453c"/><rect x="${x + 40}" y="600" width="40" height="30" fill="#fff"/><rect x="${x}" y="1040" width="40" height="40" fill="#fff"/><rect x="${x + 40}" y="1040" width="40" height="40" fill="#e8453c"/>`;
  let trees = "";
  for (let x = 60; x < 1920; x += 220) trees += `<circle cx="${x}" cy="470" r="70" fill="#3daa4a" stroke="${INK}" stroke-width="8"/><circle cx="${x - 22}" cy="448" r="26" fill="#ffffff" opacity=".22"/><rect x="${x - 12}" y="530" width="24" height="60" fill="#7a4a21" stroke="${INK}" stroke-width="6"/>`;
  let hills = `<path d="M0 420 Q240 260 520 380 Q800 240 1100 370 Q1400 230 1700 360 Q1820 320 1920 340 L1920 600 L0 600 Z" fill="#6cc96a" filter="url(#far)"/>`;
  return BG(`
    <rect width="1920" height="1080" fill="url(#sky)"/>
    <circle cx="1650" cy="150" r="80" fill="#fff3a0"/><circle cx="1650" cy="150" r="180" fill="url(#glow)"/>
    <ellipse cx="300" cy="200" rx="160" ry="50" fill="#fff" opacity=".9"/><ellipse cx="1100" cy="140" rx="200" ry="56" fill="#fff" opacity=".8"/>
    ${hills}
    <rect y="420" width="1920" height="180" fill="#8be07f" opacity=".6"/>
    ${trees}
    <defs><linearGradient id="road" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4f5863"/><stop offset="1" stop-color="#6b7480"/></linearGradient></defs>
    <rect y="630" width="1920" height="410" fill="url(#road)"/>
    <path d="M0 835 L1920 835" stroke="#fff" stroke-width="10" stroke-dasharray="80 60"/>
    <rect y="630" width="1920" height="40" fill="#14213d" opacity=".25"/>
    ${curb}
  `);
}

function dodgeball() {
  return S(110, 110, `<circle cx="55" cy="55" r="46" fill="#e8453c"/><path d="M30 34 Q46 22 62 26" fill="none" stroke="#ffffff" stroke-width="8" opacity=".7"/>`);
}
function bgSumo() {
  return BG(`
    <defs>
      <radialGradient id="sumospot" cx=".5" cy=".6" r=".6"><stop offset="0" stop-color="#b9763a"/><stop offset="1" stop-color="#3a200c"/></radialGradient>
      <linearGradient id="clay" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0d49c"/><stop offset="1" stop-color="#c99f5c"/></linearGradient>
    </defs>
    <rect width="1920" height="1080" fill="url(#sumospot)"/>
    ${crowd(330, 3, 0.9)}
    <rect y="0" width="1920" height="300" fill="#3a200c"/>
    <path d="M140 0 L140 130 Q960 250 1780 130 L1780 0" fill="#7a2a90" stroke="${INK}" stroke-width="10"/>
    <path d="M140 130 Q960 250 1780 130" fill="none" stroke="#ffd23f" stroke-width="12"/>
    <path d="M300 160 L300 260 M960 200 L960 320 M1620 160 L1620 260" stroke="#e8453c" stroke-width="16" stroke-linecap="round"/>
    <circle cx="300" cy="275" r="18" fill="#e8453c"/><circle cx="960" cy="335" r="18" fill="#e8453c"/><circle cx="1620" cy="275" r="18" fill="#e8453c"/>
    <ellipse cx="960" cy="560" rx="900" ry="200" fill="url(#glow)" opacity=".8"/>
    <ellipse cx="960" cy="790" rx="940" ry="320" fill="#8a5a2a"/>
    <ellipse cx="960" cy="760" rx="900" ry="300" fill="url(#clay)" stroke="${INK}" stroke-width="10"/>
    <ellipse cx="960" cy="740" rx="700" ry="220" fill="none" stroke="#fff8e7" stroke-width="18"/>
    <ellipse cx="960" cy="700" rx="600" ry="140" fill="#ffffff" opacity=".12" filter="url(#soft)"/>
    <path d="M900 700 L900 780 M1020 700 L1020 780" stroke="#fff8e7" stroke-width="12"/>
  `);
}
function bgCourt() {
  let stripes = "";
  for (let i = 0; i < 12; i++) stripes += `<rect x="${i * 160}" y="200" width="80" height="380" fill="#ffffff" opacity=".12"/>`;
  return BG(`
    <defs><linearGradient id="courtfloor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a6ae8"/><stop offset="1" stop-color="#1747b0"/></linearGradient>
    <linearGradient id="padwall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe066"/><stop offset="1" stop-color="#f5b82e"/></linearGradient></defs>
    <rect width="1920" height="200" fill="url(#sky)"/>
    ${lights(400, 70)}${lights(1520, 70)}
    <rect y="200" width="1920" height="380" fill="url(#padwall)"/>${stripes}
    <rect y="200" width="1920" height="30" fill="#14213d" opacity=".2"/>
    <rect y="580" width="1920" height="500" fill="url(#courtfloor)"/>
    <rect y="580" width="1920" height="500" fill="url(#shine)" opacity=".5"/>
    <path d="M960 580 L960 1080" stroke="#fff" stroke-width="12"/>
    <path d="M0 580 L1920 580" stroke="${INK}" stroke-width="10"/>
    <circle cx="960" cy="830" r="140" fill="none" stroke="#fff" stroke-width="10"/>
    <ellipse cx="960" cy="700" rx="700" ry="90" fill="#ffffff" opacity=".1" filter="url(#soft)"/>
  `);
}

function shuriken() {
  const pts = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 ? 16 : 52;
    pts.push(`${(55 + Math.cos(a) * r).toFixed(1)},${(55 + Math.sin(a) * r).toFixed(1)}`);
  }
  return S(110, 110, `<polygon points="${pts.join(" ")}" fill="#9aa7b8"/><circle cx="55" cy="55" r="11" fill="${INK}"/><circle cx="55" cy="55" r="5" fill="#ffffff"/>`);
}
function target() {
  return S(340, 440, `
    <rect x="160" y="300" width="22" height="130" fill="#7a4a21"/>
    <rect x="110" y="410" width="120" height="22" rx="8" fill="#7a4a21"/>
    <circle cx="170" cy="170" r="150" fill="#f2d48b"/>
    <circle cx="170" cy="170" r="118" fill="#e8453c"/>
    <circle cx="170" cy="170" r="84" fill="#fff8e7"/>
    <circle cx="170" cy="170" r="50" fill="#e8453c"/>
    <circle cx="170" cy="170" r="18" fill="#ffd23f"/>`);
}
function bgNinja() {
  let stars = "";
  let k = 5;
  for (let i = 0; i < 60; i++) {
    k = (k * 53 + 19) % 1013;
    stars += `<circle cx="${(k * 17) % 1920}" cy="${(k * 3) % 420}" r="${1 + (k % 3)}" fill="#ffffff" opacity="${0.4 + (k % 5) * 0.1}"/>`;
  }
  let planks = "";
  for (let i = -4; i < 20; i++) {
    const xt = 960 + (i * 120 - 960) * 0.8, xb = 960 + (i * 120 - 960) * 1.5;
    planks += `<path d="M${xt} 720 L${xt + 96} 720 L${xb + 180} 1080 L${xb} 1080 Z" fill="${i % 2 ? "#6b4a8a" : "#5d3f7a"}" stroke="#3e2856" stroke-width="3"/>`;
  }
  return BG(`
    <rect width="1920" height="1080" fill="url(#dusk)"/>${stars}
    <circle cx="1500" cy="190" r="110" fill="#fff6c8"/><circle cx="1500" cy="190" r="260" fill="url(#glow)"/>
    <circle cx="1460" cy="160" r="18" fill="#efe2a0"/><circle cx="1540" cy="220" r="12" fill="#efe2a0"/>
    <path d="M0 520 L160 420 L320 500 L520 380 L760 500 L980 410 L1220 520 L1460 430 L1700 520 L1920 450 L1920 720 L0 720 Z" fill="#24306a" filter="url(#far)"/>
    <path d="M120 720 L120 470 L360 470 L360 720 M80 470 L400 470 L360 420 L120 420 Z" fill="#1a2350"/>
    <path d="M1560 720 L1560 500 L1800 500 L1800 720 M1520 500 L1840 500 L1800 450 L1560 450 Z" fill="#1a2350"/>
    <rect y="700" width="1920" height="30" fill="#2a1a3d"/>
    ${planks}
    <rect y="720" width="1920" height="360" fill="url(#shine)" opacity=".25"/>
    <ellipse cx="1500" cy="860" rx="500" ry="90" fill="#ffffff" opacity=".08" filter="url(#soft)"/>
  `);
}


// ----- story props -----
function melon() {
  let stripes = "";
  for (let i = -3; i <= 3; i++) stripes += `<path d="M${120 + i * 26} 18 Q${120 + i * 34} 100 ${120 + i * 26} 182" stroke="#1f6b2a" stroke-width="12" fill="none"/>`;
  return S(240, 200, `<clipPath id="mc"><ellipse cx="120" cy="100" rx="110" ry="84"/></clipPath><ellipse cx="120" cy="100" rx="110" ry="84" fill="#5fbf4a"/><g clip-path="url(#mc)">${stripes}</g><ellipse cx="120" cy="100" rx="110" ry="84" fill="none" stroke="${INK}" stroke-width="${SW}"/><ellipse cx="86" cy="56" rx="26" ry="12" fill="#fff" opacity=".45"/>`);
}
function banana() {
  return S(220, 150, `<path d="M24 30 Q110 190 196 30 Q110 100 24 30 Z" fill="#ffd23f" stroke="${INK}" stroke-width="${SW}" stroke-linejoin="round"/>
    <path d="M24 30 L12 14 M196 30 L208 16" stroke="${INK}" stroke-width="${SW}" stroke-linecap="round"/><path d="M60 82 Q110 118 160 82" stroke="#e0a800" stroke-width="6" fill="none"/>`);
}
function glue() {
  return S(160, 250, `<rect x="62" y="10" width="36" height="50" rx="10" fill="#f58a1f" stroke="${INK}" stroke-width="${SW}"/>
    <rect x="20" y="56" width="120" height="184" rx="26" fill="#ffffff" stroke="${INK}" stroke-width="${SW}"/>
    <rect x="20" y="110" width="120" height="70" fill="#4cc3ff"/><rect x="20" y="56" width="120" height="184" rx="26" fill="none" stroke="${INK}" stroke-width="${SW}"/>
    <text x="80" y="160" font-family="Arial Black,Arial" font-weight="900" font-size="26" text-anchor="middle" fill="${INK}">GLUE</text>`);
}
function fish() {
  return S(320, 160, `<path d="M40 80 Q40 30 110 40 L230 50 Q290 40 300 80 Q290 120 230 110 L110 120 Q40 130 40 80 Z" fill="#ffd23f" stroke="${INK}" stroke-width="${SW}"/>
    <circle cx="80" cy="68" r="9" fill="${INK}"/><path d="M296 80 L318 40 L318 120 Z" fill="#f58a1f" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>
    <path d="M44 92 Q60 100 76 94" stroke="${INK}" stroke-width="5" fill="none"/><path d="M150 50 L180 20 L200 52" fill="#f58a1f" stroke="${INK}" stroke-width="6"/>`);
}
function keys() {
  return S(200, 170, `<circle cx="60" cy="60" r="40" fill="none" stroke="#9aa7b8" stroke-width="14"/><circle cx="60" cy="60" r="40" fill="none" stroke="${INK}" stroke-width="4"/>
    <path d="M90 80 L180 130 L170 148 L150 136 L144 150 L128 142 L134 128 L82 98 Z" fill="#ffd23f" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>
    <path d="M70 96 L110 160 L92 166 L84 150 L72 158 L64 146 L72 138 L54 106 Z" fill="#f2d48b" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>`);
}
function sack() {
  return S(240, 270, `<path d="M70 70 Q20 140 30 220 Q40 262 120 262 Q200 262 210 220 Q220 140 170 70 Z" fill="#c98b4a" stroke="${INK}" stroke-width="${SW}" stroke-linejoin="round"/>
    <path d="M80 70 L60 30 L100 50 L120 20 L140 50 L180 30 L160 70" fill="#c98b4a" stroke="${INK}" stroke-width="${SW}" stroke-linejoin="round"/>
    <rect x="70" y="62" width="100" height="18" rx="9" fill="#7a4a21"/>
    <text x="120" y="190" font-family="Arial Black,Arial" font-weight="900" font-size="60" text-anchor="middle" fill="#7a4a21">?</text>`);
}
function piece() {
  let stitch = "";
  for (let x = 30; x < 250; x += 22) stitch += `<path d="M${x} 24 L${x + 10} 24 M${x} 74 L${x + 10} 74" stroke="#bfe6ff" stroke-width="4"/>`;
  return S(280, 100, `<rect x="10" y="10" width="260" height="80" rx="16" fill="#2f7de1" stroke="${INK}" stroke-width="${SW}"/>${stitch}<rect x="24" y="18" width="110" height="14" rx="7" fill="#fff" opacity=".4"/>`);
}
function pie() {
  return S(220, 140, `<path d="M20 70 L200 70 L180 120 L40 120 Z" fill="#c98b4a" stroke="${INK}" stroke-width="${SW}" stroke-linejoin="round"/>
    <path d="M14 72 Q30 20 70 40 Q100 6 140 36 Q180 14 206 72 Z" fill="#ffffff" stroke="${INK}" stroke-width="${SW}" stroke-linejoin="round"/><circle cx="110" cy="26" r="14" fill="#e8453c" stroke="${INK}" stroke-width="5"/>`);
}
function cloud() {
  return S(340, 240, `<path d="M70 190 Q10 190 20 140 Q20 90 80 100 Q90 30 160 40 Q220 10 250 70 Q320 60 320 130 Q330 190 260 190 Z" fill="#e6e1f5" stroke="${INK}" stroke-width="${SW}" stroke-linejoin="round"/>
    <path d="M90 150 Q130 120 170 150 M190 140 Q220 120 250 140" stroke="#b9b0d6" stroke-width="8" fill="none" stroke-linecap="round"/>`);
}
function scroll() {
  return S(300, 220, `<rect x="40" y="30" width="220" height="160" fill="#f7e7c1" stroke="${INK}" stroke-width="${SW}"/>
    <rect x="20" y="16" width="260" height="28" rx="14" fill="#c98b4a" stroke="${INK}" stroke-width="${SW}"/><rect x="20" y="176" width="260" height="28" rx="14" fill="#c98b4a" stroke="${INK}" stroke-width="${SW}"/>
    <path d="M70 80 Q110 60 150 90 T230 80" stroke="#e8453c" stroke-width="6" fill="none" stroke-dasharray="12 10"/><path d="M210 120 l20 20 m0 -20 l-20 20" stroke="#e8453c" stroke-width="8"/>
    <circle cx="80" cy="140" r="12" fill="#2f7de1"/>`);
}

const ASSETS = {
  melon: [240, 200, melon],
  banana: [220, 150, banana],
  glue: [160, 250, glue],
  fish: [320, 160, fish],
  keys: [200, 170, keys],
  sack: [240, 270, sack],
  piece: [280, 100, piece],
  pie: [220, 140, pie],
  cloud: [340, 240, cloud],
  scroll: [300, 220, scroll],
  shuriken: [110, 110, shuriken],
  target: [340, 440, target],
  bg_ninja: [1920, 1080, bgNinja],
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
