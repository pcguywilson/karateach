// Writes the list of voice clips to record (audio/RECORDING-LIST.csv and .md).
// "speak" is what to paste into the TTS tool: native script reads far better than
// romaji. "sounds like" is a guide for checking each clip by ear.
// Run: node art/voice-list.mjs

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { TERMS } from "../js/terms.js";
import { clipName } from "../js/speech.js";
import { HOWTO, howtoClip } from "../js/howto.js";
import { allStoryLines, storyClip } from "../js/story.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(here, "..", "audio");

// handbook spelling -> [native script, sounds like]
const KO = {
  Sangdan: ["상단", "SAHNG-dahn"],
  Chungdan: ["중단", "JOONG-dahn"],
  Hardan: ["하단", "HAH-dahn"],
  "Hardan Marki": ["하단 막기", "HAH-dahn MAHK-kee"],
  "Chukyo Marki": ["추켜 막기", "CHOO-kyuh MAHK-kee"],
  "An Marki": ["안막기", "AHN MAHK-kee"],
  "Anuro Marki": ["안으로 막기", "AH-nuh-roh MAHK-kee"],
  Hana: ["하나", "HAH-nah"],
  Dool: ["둘", "DOOL"],
  Set: ["셋", "SET"],
  Net: ["넷", "NET"],
  Tauset: ["다섯", "dah-SUHT"],
  Yauset: ["여섯", "yuh-SUHT"],
  Ilgope: ["일곱", "IL-gop"],
  Yaudul: ["여덟", "yuh-DUHL"],
  Ahop: ["아홉", "AH-hop"],
  Yaul: ["열", "YUHL"],
  "Dae Ryon": ["대련", "DAY-ryun"],
  "Do Bak": ["도복", "DOH-bohk"],
  "Sa Bum": ["사범", "SAH-bum"],
  "Sa Bum Nim": ["사범님", "SAH-bum-nim"],
  Dojang: ["도장", "DOH-jahng"],
  Shijak: ["시작", "SHEE-jahk"],
  Goman: ["그만", "GUH-mahn"],
  Charyut: ["차렷", "chah-RYUHT"],
  Kyungye: ["경례", "KYUNG-yeh"],
  Kihap: ["기합", "KEE-hahp"],
  Hyung: ["형", "HYUNG"],
  Gup: ["급", "GUP"],
  Dan: ["단", "DAHN"],
  "Yu Dan Ja": ["유단자", "YOO-dahn-jah"],
  "Kwan Jang Nim": ["관장님", "KWAHN-jahng-nim"],
  "Chongul Sogi": ["전굴 서기", "CHUN-gool SUH-gee"],
  "Fugul Sogi": ["후굴 서기", "HOO-gool SUH-gee"],
  "Kima Sogi": ["기마 서기", "KEE-mah SUH-gee"],
  Chunbi: ["준비", "JOON-bee"],
  "Twitpal Sogi": ["뒷발 서기", "TWEET-pahl SUH-gee"],
  "Ap Chagi": ["앞 차기", "AHP chah-gee"],
  "Yop Chagi": ["옆 차기", "YUP chah-gee"],
  "Tiro Chagi": ["뒤로 차기", "TWEE-roh chah-gee"],
  "Tolyo Chagi": ["돌려 차기", "TOHL-lyuh chah-gee"],
  "(Ap) Jirugi": ["앞 지르기", "AHP jee-ruh-gee"],
  "Pandae Jirugi": ["반대 지르기", "PAHN-day jee-ruh-gee"],
  Sudo: ["수도", "SOO-doh"],
  "E Kwon": ["이권", "EE-kwon"],
};

const JA = {
  Jodan: ["じょうだん", "JOH-dahn"],
  Chudan: ["ちゅうだん", "CHOO-dahn"],
  Gedan: ["げだん", "GEH-dahn"],
  "Gedan Barai": ["げだんばらい", "GEH-dahn bah-RYE"],
  "Age Uke": ["あげうけ", "AH-geh OO-keh"],
  "Uchi Uke": ["うちうけ", "OO-chee OO-keh"],
  "Soto Uke": ["そとうけ", "SOH-toh OO-keh"],
  "O Goshi": ["おおごし", "OH GOH-shee"],
  "O Soto Gari": ["おおそとがり", "OH SOH-toh GAH-ree"],
  Shihonage: ["しほうなげ", "shee-HOH-nah-geh"],
  Kotegaeshi: ["こてがえし", "koh-teh-GAI-shee"],
  Seiza: ["せいざ", "SAY-zah"],
  Anza: ["あんざ", "AHN-zah"],
  Ichi: ["いち", "EE-chee"],
  Ni: ["にー", "NEE"],
  San: ["さん", "SAHN"],
  Shi: ["しー", "SHEE"],
  Go: ["ごー", "GOH"],
  Roku: ["ろく", "ROH-koo"],
  Shichi: ["しち", "SHEE-chee"],
  Hachi: ["はち", "HAH-chee"],
  Ku: ["くー", "KOO"],
  Ju: ["じゅう", "JOO"],
  Kumite: ["くみて", "KOO-mee-teh"],
  Gi: ["ぎー", "GEE"],
  Sensei: ["せんせい", "SEN-say"],
  Shihan: ["しはん", "SHEE-hahn"],
  Dojo: ["どうじょう", "DOH-joh"],
  Hajime: ["はじめ", "hah-JEE-meh"],
  Yame: ["やめ", "YAH-meh"],
  Keoitskei: ["きをつけ", "kee-oh-TSKEH"],
  Rei: ["れい", "RAY"],
  Kiai: ["きあい", "KEE-eye"],
  Kata: ["かた", "KAH-tah"],
  Kyu: ["きゅう", "KYOO"],
  Dan: ["だん", "DAHN"],
  "Yu Dan Sha": ["ゆうだんしゃ", "YOO-dahn-shah"],
  Hanshi: ["はんし", "HAHN-shee"],
  "Zenkutsu Dachi": ["ぜんくつだち", "ZEN-koo-tsoo DAH-chee"],
  "Kokutsu Dachi": ["こうくつだち", "KOH-koo-tsoo DAH-chee"],
  "Kiba Dachi": ["きばだち", "KEE-bah DAH-chee"],
  Yoi: ["ようい", "YOH-ee"],
  "Neko Ashi Dachi": ["ねこあしだち", "NEH-koh AH-shee DAH-chee"],
  "Mae Geri": ["まえげり", "MAH-eh GEH-ree"],
  "Yoko Geri": ["よこげり", "YOH-koh GEH-ree"],
  "Ushiro Geri": ["うしろげり", "oo-SHEE-roh GEH-ree"],
  "Mawashi Geri": ["まわしげり", "mah-WAH-shee GEH-ree"],
  "(Oi) Zuki": ["おいづき", "OY-zoo-kee"],
  "Gyaku Zuki": ["ぎゃくづき", "GYAH-koo ZOO-kee"],
  Shuto: ["しゅとう", "SHOO-toh"],
  Uraken: ["うらけん", "OO-rah-ken"],
  "Ippon Seoinage": ["いっぽんせおいなげ", "eep-PON seh-OY-nah-geh"],
  "Tomoe Nage": ["ともえなげ", "toh-MOH-eh NAH-geh"],
  "Tawara Gaeshi": ["たわらがえし", "tah-WAH-rah GAI-shee"],
  "Ashi Barai": ["あしばらい", "AH-shee bah-RYE"],
  Yuko: ["ゆうこう", "YOO-koh"],
  Wazari: ["わざあり", "wah-zah-AH-ree"],
  Ippon: ["いっぽん", "eep-PON"],
  Aka: ["あか", "AH-kah"],
  Ao: ["あお", "AH-oh"],
  Jogai: ["じょうがい", "JOH-guy"],
};

// Korean terms where the dojo's word is not the standard dictionary word, so a
// TTS voice reading the Hangul may not match what the class says.
const CHECK = new Set(["E Kwon", "Chukyo Marki", "Tauset", "Yauset", "Yaudul", "Yaul", "Keoitskei"]);

// Japanese entries written with word breaks, for the syllable clips only.
const JA_WORDS = {
  "Gedan Barai": "げだん ばらい", "Age Uke": "あげ うけ", "Uchi Uke": "うち うけ", "Soto Uke": "そと うけ",
  "O Goshi": "おお ごし", "O Soto Gari": "おお そと がり", "Zenkutsu Dachi": "ぜんくつ だち",
  "Kokutsu Dachi": "こうくつ だち", "Kiba Dachi": "きば だち", "Neko Ashi Dachi": "ねこ あし だち",
  "Mae Geri": "まえ げり", "Yoko Geri": "よこ げり", "Ushiro Geri": "うしろ げり", "Mawashi Geri": "まわし げり",
  "(Oi) Zuki": "おい づき", "Gyaku Zuki": "ぎゃく づき", "Ippon Seoinage": "いっぽん せおい なげ",
  "Tomoe Nage": "ともえ なげ", "Tawara Gaeshi": "たわら がえし", "Ashi Barai": "あし ばらい", "Yu Dan Sha": "ゆう だん しゃ",
  "Shihonage": "しほう なげ", "Kotegaeshi": "こて がえし",
};

// Syllable by syllable, for the emphasized clip: commas make the voice say each
// syllable on its own. Korean: one Hangul block per syllable. Japanese: kana
// grouped into syllables (small kana, ー, ん and long vowels join the one before).
function syllables(text, lang) {
  const words = text.split(/\s+/).filter(Boolean);
  if (lang === "ko") return words.map((w) => [...w].join(", ")).join(". ");
  const small = "ゃゅょぁぃぅぇぉャュョー";
  const oRow = "おこそとのほもよろごぞどぼぽょ";
  const eRow = "えけせてねへめれげぜでべぺ";
  const uRow = "うくすつぬふむゆるぐずづぶぷ";
  const out = [];
  for (const w of words) {
    const syl = [];
    let carry = "";
    for (const ch of w) {
      const prev = syl[syl.length - 1] || "";
      const last = prev.slice(-1);
      if (ch === "っ" && !prev) carry += ch;
      else if (prev && (ch === "っ" || (ch === "お" && oRow.includes(last)) || small.includes(ch) || ch === "ん" || (ch === "う" && (oRow.includes(last) || uRow.includes(last) || last === "ゅ" || last === "ょ")) || (ch === "い" && eRow.includes(last)))) syl[syl.length - 1] += ch;
      else {
        syl.push(carry + ch);
        carry = "";
      }
    }
    out.push(syl.join("、 "));
  }
  return out.join("。 ");
}

const VOICE = { ko: "ko-KR-SunHiNeural", ja: "ja-JP-NanamiNeural", en: "en-US-AndrewNeural" };
const rows = [];
const missing = [];
for (const term of TERMS) {
  if (term.kind === "fact") {
    rows.push({ file: clipName(term, "en"), lang: "en", speak: `${term.a}.`, handbook: term.a, like: "", note: `answer to: ${term.q}` });
    continue;
  }
  for (const lang of ["ko", "ja"]) {
    const word = term[lang];
    if (!word) continue;
    const map = lang === "ko" ? KO : JA;
    const hit = map[word];
    if (!hit) missing.push(`${lang} ${word}`);
    rows.push({
      file: clipName(term, lang),
      lang,
      speak: hit ? hit[0] : word,
      handbook: word,
      like: hit ? hit[1] : "",
      note: `${term.en}${CHECK.has(word) ? " (check by ear against class)" : ""}`,
      rate: "-25%",
    });
    rows.push({
      file: clipName(term, lang, true),
      lang,
      speak: hit ? hit[0] : word,
      handbook: word,
      like: hit ? hit[1] : "",
      note: `${term.en}, slow`,
      rate: "-55%",
      slow: true,
    });
    rows.push({
      file: clipName(term, lang, "syl"),
      lang,
      speak: syllables(lang === "ja" && JA_WORDS[word] ? JA_WORDS[word] : hit ? hit[0] : word, lang),
      handbook: word,
      like: hit ? hit[1] : "",
      note: `${term.en}, one syllable at a time`,
      rate: "-35%",
      slow: true,
    });
  }
  rows.push({ file: clipName(term, "en"), lang: "en", speak: `${term.en}.`, handbook: term.en, like: "", note: "English meaning" });
}
for (const [id, text] of Object.entries(HOWTO)) {
  rows.push({ file: howtoClip(id), lang: "en", speak: text, handbook: "", like: "", note: `how to play: ${id}` });
}
for (const [id, text] of allStoryLines()) {
  rows.push({ file: storyClip(id), lang: "en", speak: text, handbook: "", like: "", note: `story: ${id}` });
}
if (missing.length) {
  console.error("No pronunciation for:", missing.join(", "));
  process.exitCode = 1;
}

const csvCell = (v) => `"${String(v).replace(/"/g, '""')}"`;
const header = ["file", "language", "voice", "text to speak", "handbook spelling", "sounds like", "note", "rate"];
const csv = [header, ...rows.map((r) => [r.file, r.lang, VOICE[r.lang], r.speak, r.handbook, r.like, r.note, r.rate || ""])]
  .map((r) => r.map(csvCell).join(","))
  .join("\r\n");
fs.writeFileSync(path.join(outDir, "RECORDING-LIST.csv"), "﻿" + csv + "\r\n");

const count = (l) => rows.filter((r) => r.lang === l && !r.slow).length;
let md = `# Karateach voice clips\n\n${rows.length} clips: ${count("ko")} Korean, ${count("ja")} Japanese, ${count("en")} English.\n\n`;
md += "Save each clip as MP3 at the path in the File column (inside the repo's `audio` folder). Any clip that is missing falls back to the phone's own voice, so they can come in a few at a time.\n\n";
md += "Paste the **Speak** text into the TTS tool. Korean and Japanese are written in Hangul and kana because the voices read those far better than romaji. **Sounds like** is a guide for checking each one by ear. If a clip doesn't match how the class says it, try the handbook spelling instead.\n\n";
md += "Each Korean and Japanese word also has a slow copy in `ko-slow` and `ja-slow` (rate column in the CSV).\n\n";
md += `Suggested voices: Korean ${VOICE.ko}, Japanese ${VOICE.ja}, English ${VOICE.en}. Slightly slower than normal reads best for a learner, around rate -10%.\n\n`;
for (const [lang, title] of [["ko", "Korean"], ["ja", "Japanese"], ["en", "English"]]) {
  md += `## ${title}\n\n| File | Speak | Handbook | Sounds like | Note |\n|---|---|---|---|---|\n`;
  for (const r of rows.filter((x) => x.lang === lang && !x.slow)) md += `| ${r.file.replace("audio/", "")} | ${r.speak} | ${r.handbook} | ${r.like} | ${r.note} |\n`;
  md += "\n";
}
fs.writeFileSync(path.join(outDir, "RECORDING-LIST.md"), md);
console.log(`${rows.length} clips (ko ${count("ko")}, ja ${count("ja")}, en ${count("en")}, plus ${rows.filter((r) => r.slow).length} slow)`);
