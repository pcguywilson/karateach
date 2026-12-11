// Handbook terms. Spelling is copied from the student handbook and is the answer key.
// ko or ja is null where the handbook gives no term in that language.
// accept lists extra English answers that count as right when spoken.

export const BELTS = [
  { id: "yellow", name: "Yellow Belt", gup: "8th Gup", color: "#F7D224", playable: true },
  { id: "orange", name: "Orange Belt", gup: "7th Gup", color: "#F58A1F", playable: true },
  { id: "green", name: "Green Belt", gup: "6th Gup", color: "#3DAA4A", playable: true },
  { id: "bluestripe", name: "Blue Stripe", gup: "5th Gup", color: "#3DAA4A", stripe: "#1E5BD8", playable: true },
  { id: "blue", name: "Blue Belt", gup: "4th Gup", color: "#1E5BD8", playable: true },
  { id: "brownstripe", name: "Brown Stripe", gup: "3rd Gup", color: "#1E5BD8", stripe: "#7A4A21", playable: false },
  { id: "brown", name: "Brown Belt", gup: "2nd Gup", color: "#7A4A21", playable: false },
  { id: "blackstripe", name: "Black Stripe", gup: "1st Gup", color: "#7A4A21", stripe: "#111111", playable: false },
];

// Practice mixes: a "test" that draws only from the listed belts, with no
// review share. Picked like a test, but not a belt he can hold.
export const MIXES = [
  { id: "oldstripes", name: "Old Stripes Review", gup: "Yellow, Orange & Green words", color: "#F58A1F", belts: ["yellow", "orange", "green"] },
];

export function mixById(id) {
  return MIXES.find((m) => m.id === id) || null;
}

// The belt or mix a test id names, for its name and dot.
export function testInfo(id) {
  return mixById(id) || BELTS[beltIndex(id)] || BELTS[0];
}

export function beltIndex(id) {
  return BELTS.findIndex((b) => b.id === id);
}

function t(belt, cat, en, ko, ja, accept = []) {
  const slug = en.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  return { id: `${belt}:${slug}`, kind: "term", belt, cat, en, ko, ja, accept };
}

function f(belt, id, q, a, wrong, accept = []) {
  return { id: `${belt}:q-${id}`, kind: "fact", belt, cat: "fact", q, a, wrong, accept };
}

export const TERMS = [
  // Blue Stripe, 5th Gup
  t("bluestripe", "section", "High Section", "Sangdan", "Jodan", ["high"]),
  t("bluestripe", "section", "Middle Section", "Chungdan", "Chudan", ["middle"]),
  t("bluestripe", "section", "Low Section", "Hardan", "Gedan", ["low"]),
  t("bluestripe", "block", "Low Block", "Hardan Marki", "Gedan Barai"),
  t("bluestripe", "block", "Rising Block", "Chukyo Marki", "Age Uke", ["rising"]),
  t("bluestripe", "block", "Inner Block", "An Marki", "Uchi Uke", ["inner"]),
  t("bluestripe", "block", "Inward Block", "Anuro Marki", "Soto Uke", ["inward"]),
  t("bluestripe", "throw", "Major Hip Throw", null, "O Goshi", ["hip throw"]),
  t("bluestripe", "throw", "Major Outer Reap", null, "O Soto Gari", ["outer reap"]),
  t("bluestripe", "throw", "Four Corner Throw", null, "Shihonage", ["four corner", "4 corner throw", "4 corner"]),
  t("bluestripe", "throw", "Wrist Reversal Throw", null, "Kotegaeshi", ["wrist reversal"]),
  t("bluestripe", "sit", "Formal Sitting on the Knees", null, "Seiza", ["sitting on the knees", "sitting on knees", "formal sitting", "correct sitting", "sitting on your knees"]),
  t("bluestripe", "sit", "Sitting Cross-Legged", null, "Anza", ["cross legged", "criss cross", "sitting cross legged"]),

  // Yellow, 8th Gup
  t("yellow", "count", "One", "Hana", "Ichi", ["1"]),
  t("yellow", "count", "Two", "Dool", "Ni", ["2"]),
  t("yellow", "count", "Three", "Set", "San", ["3"]),
  t("yellow", "count", "Four", "Net", "Shi", ["4"]),
  t("yellow", "count", "Five", "Tauset", "Go", ["5"]),
  t("yellow", "count", "Six", "Yauset", "Roku", ["6"]),
  t("yellow", "count", "Seven", "Ilgope", "Shichi", ["7"]),
  t("yellow", "count", "Eight", "Yaudul", "Hachi", ["8"]),
  t("yellow", "count", "Nine", "Ahop", "Ku", ["9"]),
  t("yellow", "count", "Ten", "Yaul", "Ju", ["10"]),
  t("yellow", "basic", "Free Sparring", "Dae Ryon", "Kumite", ["sparring"]),
  t("yellow", "basic", "Uniform", "Do Bak", "Gi"),
  t("yellow", "person", "Instructor", "Sa Bum", "Sensei", ["teacher"]),
  t("yellow", "person", "Master Instructor", "Sa Bum Nim", "Shihan", ["master"]),
  t("yellow", "basic", "Training Hall", "Dojang", "Dojo", ["training"]),
  t("yellow", "command", "Begin", "Shijak", "Hajime", ["start"]),
  t("yellow", "command", "Stop", "Goman", "Yame"),
  f("yellow", "tkd-country", "Where does Tae Kwon Do come from?", "Korea", ["Japan", "China", "Okinawa"]),
  f("yellow", "karate-country", "Where does Karate come from?", "Japan", ["Korea", "China", "Brazil"], ["okinawa"]),
  f("yellow", "tkd-means", "What does Tae Kwon Do mean?", "The Way of the Hands and Feet", ["Empty Hand", "True Spirit", "Correct Mind"], ["hands and feet", "way of the hands and feet"]),
  f("yellow", "karate-means", "What does Karate mean?", "Empty Hand", ["True Spirit", "Correct Mind", "Hands and Feet"], ["empty hand", "china hand", "empty hands"]),
  f("yellow", "chongshin-means", "What does Chong Shin mean?", "True Spirit", ["Correct Mind", "Empty Hand", "Hands and Feet"], ["true spirit"]),
  f("yellow", "shoshin-means", "What does Sho Shin mean?", "Correct Mind", ["True Spirit", "Empty Hand", "Hands and Feet"], ["correct mind"]),
  f("yellow", "style", "What is our style called in Korean?", "Chong Shin Kwan", ["Sho Shin Kan", "Tae Kwon Do", "Kumite"]),

  // Orange, 7th Gup
  t("orange", "command", "Attention", "Charyut", "Keoitskei"),
  t("orange", "command", "Bow", "Kyungye", "Rei"),
  t("orange", "basic", "Yell", "Kihap", "Kiai", ["spirit yell", "spirit meeting", "yell"]),
  t("orange", "basic", "Form", "Hyung", "Kata", ["pattern", "forms"]),
  t("orange", "rank", "Grade Level", "Gup", "Kyu", ["grade", "grade level under black belt"]),
  t("orange", "rank", "Degree", "Dan", "Dan"),
  t("orange", "rank", "Black Belt", "Yu Dan Ja", "Yu Dan Sha"),
  t("orange", "person", "Grand Master", "Kwan Jang Nim", "Hanshi", ["grandmaster"]),
  f("orange", "aikido-country", "Where does Aikido come from?", "Japan", ["Korea", "China", "Brazil"]),
  f("orange", "judo-country", "Where does Judo come from?", "Japan", ["Korea", "China", "Brazil"]),
  f("orange", "president", "Who is President of the Chong Shin Association?", "Master Roger Jarrett", ["Funakoshi Gichin", "Jigoro Kano", "Choi Hong Hi"], ["roger jarrett", "jarrett", "master jarrett"]),

  // Green, 6th Gup
  t("green", "stance", "Front Stance", "Chongul Sogi", "Zenkutsu Dachi"),
  t("green", "stance", "Back Stance", "Fugul Sogi", "Kokutsu Dachi"),
  t("green", "stance", "Horse Stance", "Kima Sogi", "Kiba Dachi", ["horse"]),
  t("green", "stance", "Ready Posture", "Chunbi", "Yoi", ["ready", "ready stance"]),
  t("green", "stance", "Cat Stance", "Twitpal Sogi", "Neko Ashi Dachi", ["cat"]),
  t("green", "kick", "Front Kick", "Ap Chagi", "Mae Geri"),
  t("green", "kick", "Side Kick", "Yop Chagi", "Yoko Geri"),
  t("green", "kick", "Back Kick", "Tiro Chagi", "Ushiro Geri"),
  t("green", "kick", "Roundhouse Kick", "Tolyo Chagi", "Mawashi Geri", ["roundhouse", "round house kick"]),
  t("green", "strike", "Forward Punch", "(Ap) Jirugi", "(Oi) Zuki"),
  t("green", "strike", "Reverse Punch", "Pandae Jirugi", "Gyaku Zuki"),
  t("green", "strike", "Knife Hand", "Sudo", "Shuto", ["knifehand"]),
  t("green", "strike", "Back Fist", "E Kwon", "Uraken", ["backfist"]),

  // Blue, 4th Gup (Japanese only)
  t("blue", "throw", "One-Arm Shoulder Throw", null, "Ippon Seoinage", ["one arm shoulder throw", "shoulder throw"]),
  t("blue", "throw", "Stomach Throw", null, "Tomoe Nage", ["circle throw"]),
  t("blue", "throw", "Rice Bag Reversal Throw", null, "Tawara Gaeshi", ["rice bag", "rice bag reversal"]),
  t("blue", "throw", "Foot Sweep", null, "Ashi Barai"),
  t("blue", "score", "One Point Technique", null, "Yuko", ["one point", "1 point"]),
  t("blue", "score", "Two Point Technique", null, "Wazari", ["two point", "2 point"]),
  t("blue", "score", "Three Point Technique", null, "Ippon", ["three point", "3 point"]),
  t("blue", "color", "Red", null, "Aka"),
  t("blue", "color", "Blue", null, "Ao"),
  t("blue", "score", "Out of Bounds", null, "Jogai"),
  f("blue", "kobudo", "What is Kobudo?", "The art of weapons", ["The way of the sword", "Empty hand", "Gentle way"], ["weapons", "art of weapons", "oriental weapons"]),
  f("blue", "kungfu-country", "Where does Kung Fu come from?", "China", ["Japan", "Korea", "Okinawa"]),
  f("blue", "iaido", "What is Iaido?", "The way of the sword", ["The art of weapons", "Empty hand", "Gentle way"], ["sword", "japanese sword", "way of the sword"]),
];

export const LANG_NAME = { ko: "Korean", ja: "Japanese", en: "English" };
