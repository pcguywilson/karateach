// Story breaks: "The Missing Blue Stripe". Each scene is narrated (one clip) and
// drawn on the TV from the game's own art. A scene's "tv" part is a small
// animation script the TV plays as is: actors (images), keyframes and sounds.
// Times are seconds. The stage is 1920x1080. "KID" is replaced by his belt's kid.

export const PIECES = ["soccer", "boards", "baseball", "basketball", "kart", "sumo", "dodgeball", "ninja"];

const SPORT = {
  soccer: "soccer",
  boards: "board breaking",
  baseball: "baseball",
  basketball: "basketball",
  kart: "go-kart",
  sumo: "sumo",
  dodgeball: "dodgeball",
  ninja: "ninja star",
};

const BG = {
  soccer: "bg_soccer",
  boards: "bg_dojo",
  baseball: "bg_baseball",
  basketball: "bg_court",
  kart: "bg_track",
  sumo: "bg_sumo",
  dodgeball: "bg_gym",
  ninja: "bg_ninja",
};

const PROP = {
  melon: [240, 200],
  banana: [220, 150],
  glue: [160, 250],
  fish: [320, 160],
  keys: [200, 170],
  sack: [240, 270],
  pie: [220, 140],
  cloud: [340, 240],
  basketball: [110, 110],
  piece: [280, 100],
};

const kid = (x = 300, y = 600) => ({ n: "kid", img: "KID", x, y, w: 300, h: 420 });
const sensei = (x = 2000, y = 520) => ({ n: "sen", img: "sensei", x, y, w: 420, h: 520 });
const ouch = (x = 2000, y = 520) => ({ n: "ouch", img: "sensei_ouch", x, y, w: 420, h: 520, o: 0 });
const fall = (x = 2000, y = 640) => ({ n: "fall", img: "sensei_fall", x, y, w: 480, h: 400, o: 0 });
const prop = (name, x, y, o = 0) => ({ n: "prop", img: name, x, y, w: PROP[name][0], h: PROP[name][1], o });

// Grumbles throws something, the kid sends it right back, and it bonks him.
function throwGag(name) {
  return {
    dur: 7,
    actors: [kid(), sensei(), ouch(), prop(name, 1300, 560)],
    keys: [
      ["sen", "translation", [0.2, 0.9, 1.1], [[2000, 520], [1260, 500], [1260, 520]]],
      ["sen", "rotation", [1.4, 1.6, 1.8, 2.0], [0, 0.12, -0.12, 0]],
      ["prop", "opacity", [2.0, 2.01, 3.8, 3.81], [0, 1, 1, 0]],
      ["prop", "translation", [2.0, 2.9, 3.1, 3.8], [[1300, 560], [560, 640], [560, 600], [1340, 560]]],
      ["prop", "rotation", [2.0, 3.8], [0, 9]],
      ["kid", "translation", [2.6, 2.9, 3.2], [[300, 600], [330, 540], [300, 600]]],
      ["kid", "rotation", [2.6, 2.9, 3.2], [0, -0.3, 0]],
      ["sen", "opacity", [3.8, 3.81], [1, 0]],
      ["ouch", "opacity", [3.8, 3.81], [0, 1]],
      ["ouch", "translation", [3.8, 4.6, 5.6], [[1260, 520], [1300, 520], [2100, 700]]],
      ["ouch", "rotation", [3.8, 4.0, 4.2, 4.4, 5.6], [0, 0.2, -0.2, 0.1, 1.2]],
    ],
    sfx: [["whoosh", 2.0], ["kick", 2.9], ["bonk", 3.8], ["boing", 4.6]],
  };
}

// Grumbles leaves a trap. The kid jumps it, and Grumbles falls for his own trick.
function trapGag(name) {
  return {
    dur: 7,
    actors: [kid(), prop(name, 900, 1080, 1), sensei(), fall()],
    keys: [
      ["sen", "translation", [0.2, 0.9, 1.9, 2.5], [[2000, 520], [1000, 520], [1000, 520], [2000, 520]]],
      ["prop", "translation", [1.0, 1.5], [[900, 1080], [880, 860]]],
      ["kid", "translation", [2.6, 3.2, 3.6, 4.0], [[300, 600], [620, 600], [900, 440], [1180, 600]]],
      ["kid", "rotation", [3.2, 3.6, 4.0], [0, -0.25, 0]],
      ["sen", "translation", [4.3, 4.9], [[2000, 520], [900, 520]]],
      ["sen", "opacity", [4.9, 4.91], [1, 0]],
      ["fall", "opacity", [4.9, 4.91], [0, 1]],
      ["fall", "translation", [4.9, 5.8], [[820, 640], [380, 700]]],
      ["fall", "rotation", [4.9, 5.8], [0, -0.3]],
    ],
    sfx: [["snap", 1.5], ["boing", 3.4], ["bonk", 4.9]],
  };
}

// Grumbles grabs something and runs. The kid chases him and comes back with it.
function stealGag(name) {
  return {
    dur: 7.5,
    actors: [kid(), prop(name, 640, 820, 1), sensei()],
    keys: [
      ["sen", "translation", [0.3, 1.0, 1.3, 2.2], [[2000, 520], [560, 520], [560, 520], [2100, 520]]],
      ["prop", "translation", [1.3, 2.2, 4.4, 5.2], [[640, 820], [2200, 700], [2200, 640], [1000, 470]]],
      ["prop", "rotation", [5.2, 5.5, 5.8], [0, 0.3, 0]],
      ["kid", "translation", [2.3, 3.3, 4.4, 5.2], [[300, 600], [2100, 600], [2100, 600], [820, 600]]],
      ["kid", "rotation", [5.2, 5.4, 5.6], [0, 0.15, 0]],
    ],
    sfx: [["whoosh", 1.3], ["whoosh", 2.4], ["ding", 5.2], ["cheer", 5.4]],
  };
}

// A cloud of smoke, Grumbles pops out laughing, and one kick blows it all away.
function smokeGag() {
  return {
    dur: 7,
    actors: [kid(), prop("cloud", 1000, 560, 1), sensei(1060, 560), fall()],
    keys: [
      ["prop", "scale", [0.3, 1.0], [[0, 0], [1.8, 1.8]]],
      ["sen", "opacity", [0, 1.4, 1.41], [0, 0, 1]],
      ["sen", "translation", [1.4, 1.9], [[1060, 700], [1060, 400]]],
      ["sen", "rotation", [1.9, 2.1, 2.3, 2.5, 2.7], [0, 0.15, -0.15, 0.15, 0]],
      ["kid", "translation", [3.0, 3.4, 3.8], [[300, 600], [620, 500], [560, 600]]],
      ["kid", "rotation", [3.0, 3.4, 3.8], [0, -0.35, 0]],
      ["prop", "opacity", [3.4, 4.2], [1, 0]],
      ["prop", "translation", [3.4, 4.2], [[1000, 560], [1500, 400]]],
      ["sen", "opacity", [3.5, 3.51], [1, 0]],
      ["fall", "opacity", [3.5, 3.51], [0, 1]],
      ["fall", "translation", [3.5, 4.6], [[1060, 500], [1700, 700]]],
      ["fall", "rotation", [3.5, 4.6], [0, 0.5]],
    ],
    sfx: [["whoosh", 0.3], ["boing", 1.6], ["kick", 3.4], ["whoosh", 3.5], ["bonk", 4.4]],
  };
}

const GAG = { throw: throwGag, trap: trapGag, steal: stealGag, smoke: () => smokeGag() };

// Two trouble scenes for each game, played in turn.
const MID = {
  soccer: [
    ["throw", "melon", "Wait! Sensei Grumbles swapped your soccer ball for a watermelon! No problem. One big kick sends it right back at him. Splat!"],
    ["smoke", null, "Poof! Grumbles hid the goal in a cloud of smoke. Silly Grumbles. One karate kick blows it all away!"],
  ],
  boards: [
    ["trap", "glue", "Sneaky! Grumbles spilled glue on the dojo floor so you would get stuck. You leap right over it, and he steps in his own glue!"],
    ["throw", "fish", "Grumbles threw a squeaky rubber fish to distract you. You bounce it right back at him. Boing!"],
  ],
  baseball: [
    ["throw", "pie", "Grumbles is pitching cream pies now! You knock it right back. Splat, right in his face!"],
    ["steal", "sack", "Grumbles grabbed the bag of baseballs and ran off! You chase him down and get it back."],
  ],
  basketball: [
    ["steal", "basketball", "Hey! Grumbles snatched the basketball! You chase him all the way around the court and grab it back."],
    ["throw", "melon", "Grumbles tossed a watermelon instead of a basketball! Nice block. It bounces right back to him."],
  ],
  kart: [
    ["steal", "keys", "Grumbles swiped your go-kart keys! You chase him down and take them back. Vroom!"],
    ["trap", "banana", "Grumbles dropped a banana peel on the track! You jump right over it, and he slips on his own peel!"],
  ],
  sumo: [
    ["smoke", null, "Grumbles is hiding in a cloud of smoke in the sumo ring! One mighty push blows it away."],
    ["throw", "pie", "Grumbles threw a pie into the ring! A sumo slap sends it flying back. Splat!"],
  ],
  dodgeball: [
    ["throw", "fish", "Grumbles snuck a rubber fish into the game! You catch it and fire it right back. Got him!"],
    ["throw", "melon", "Watch out, a watermelon! Grumbles threw it, but you bounce it right back at him!"],
  ],
  ninja: [
    ["smoke", null, "Grumbles vanished in a cloud of ninja smoke! But a real ninja can see through smoke. Hi-yah!"],
    ["trap", "glue", "Grumbles spilled glue to catch you! You leap over it like a ninja, and he gets stuck instead!"],
  ],
};

function midScene(game, i) {
  const [kind, name, text] = MID[game][i];
  return { id: `mid-${game}-${i + 1}`, text, cap: text, tv: { bg: BG[game], ...GAG[kind](name) } };
}

export function storyClip(id) {
  return `audio/en/story-${id}.mp3`;
}

export const OPENING = {
  id: "opening",
  text: "Oh no! Sensei Grumbles snatched your Blue Stripe, chopped it into eight pieces, and hid one in every game! Win a game to get its piece back. Find all eight, then face Grumbles himself!",
  tv: (() => {
    const pieces = [];
    const keys = [
      ["kid", "translation", [0, 0.1], [[600, 600], [600, 600]]],
      ["piece", "translation", [1.6, 2.3], [[640, 760], [1300, 620]]],
      ["sen", "translation", [0.6, 1.5, 2.3, 2.6], [[2000, 520], [1200, 520], [1200, 520], [1300, 470]]],
      ["piece", "opacity", [3.0, 3.01], [1, 0]],
    ];
    const sfx = [["whoosh", 0.6], ["snap", 1.6], ["crack", 3.0]];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const n = `pc${i}`;
      pieces.push({ n, img: "piece", x: 1380, y: 680, w: 140, h: 50, o: 0 });
      keys.push([n, "opacity", [3.0, 3.01], [0, 1]]);
      keys.push([n, "translation", [3.0, 4.2], [[1380, 680], [Math.round(960 + Math.cos(a) * 900), Math.round(500 + Math.sin(a) * 620)]]]);
      keys.push([n, "rotation", [3.0, 4.2], [0, 6 + i]]);
    }
    keys.push(["sen", "rotation", [4.4, 4.6, 4.8, 5.0, 5.2], [0, 0.15, -0.15, 0.15, 0]]);
    keys.push(["sen", "translation", [5.6, 6.4], [[1300, 470], [2100, 470]]]);
    keys.push(["kid", "rotation", [6.6, 6.8, 7.0, 7.2], [0, 0.2, -0.2, 0]]);
    return {
      bg: "bg_dojo",
      dur: 9,
      actors: [kid(600, 600), { n: "piece", img: "piece", x: 640, y: 760, w: 280, h: 100, o: 1 }, sensei(), ...pieces],
      keys,
      sfx,
    };
  })(),
};

export const FINALE = {
  id: "finale",
  text: "You did it! All eight pieces are back. Sensei Grumbles starts to laugh. It was a test all along, and you passed! He ties on your Blue Stripe. Kihap!",
  tv: (() => {
    const pieces = [];
    const keys = [
      ["sen", "translation", [0, 0.1], [[1200, 520], [1200, 520]]],
      ["sen", "rotation", [3.4, 3.6, 3.8, 4.0, 4.2], [0, 0.12, -0.12, 0.12, 0]],
      ["piece", "opacity", [2.4, 2.41], [0, 1]],
      ["piece", "scale", [2.4, 2.8, 3.0], [[0.3, 0.3], [1.3, 1.3], [1, 1]]],
      ["piece", "translation", [5.0, 5.8], [[760, 360], [620, 860]]],
      ["kid", "translation", [6.0, 6.3, 6.6], [[600, 600], [600, 520], [600, 600]]],
      ["fw0", "opacity", [6.2, 6.3, 7.6, 8.0], [0, 1, 1, 0]],
      ["fw1", "opacity", [6.6, 6.7, 8.0, 8.4], [0, 1, 1, 0]],
      ["fw0", "scale", [6.2, 6.8], [[0.2, 0.2], [1.2, 1.2]]],
      ["fw1", "scale", [6.6, 7.2], [[0.2, 0.2], [1.2, 1.2]]],
    ];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const n = `pc${i}`;
      pieces.push({ n, img: "piece", x: 0, y: 0, w: 140, h: 50, o: 1 });
      keys.push([n, "translation", [0.4, 2.4], [[Math.round(960 + Math.cos(a) * 1000), Math.round(500 + Math.sin(a) * 700)], [830, 380]]]);
      keys.push([n, "rotation", [0.4, 2.4], [6 + i, 0]]);
      keys.push([n, "opacity", [2.4, 2.41], [1, 0]]);
    }
    return {
      bg: "bg_boss",
      dur: 10,
      actors: [
        kid(600, 600),
        sensei(1200, 520),
        { n: "piece", img: "piece", x: 760, y: 360, w: 280, h: 100, o: 0 },
        ...pieces,
        { n: "fw0", img: "fw_0", x: 160, y: 80, w: 400, h: 400, o: 0 },
        { n: "fw1", img: "fw_1", x: 1360, y: 60, w: 400, h: 400, o: 0 },
      ],
      keys,
      sfx: [["whoosh", 0.4], ["ding", 2.4], ["boing", 3.4], ["fanfare", 5.8], ["cheer", 6.2]],
    };
  })(),
};

function wonScene(game) {
  return {
    id: `won-${game}`,
    text: `You found the ${SPORT[game]} piece of your stripe!`,
    tv: {
      bg: BG[game],
      dur: 5,
      actors: [
        kid(810, 600),
        { n: "piece", img: "piece", x: 820, y: -200, w: 280, h: 100, o: 1 },
        { n: "fw0", img: "fw_2", x: 300, y: 120, w: 400, h: 400, o: 0 },
        { n: "fw1", img: "fw_0", x: 1240, y: 100, w: 400, h: 400, o: 0 },
      ],
      keys: [
        ["piece", "translation", [0.3, 1.3], [[820, -200], [820, 400]]],
        ["piece", "rotation", [0.3, 1.3, 1.5, 1.7], [-6, 0, 0.15, 0]],
        ["piece", "scale", [1.3, 1.5, 1.7], [[1, 1], [1.3, 1.3], [1, 1]]],
        ["kid", "translation", [1.3, 1.6, 1.9], [[810, 600], [810, 530], [810, 600]]],
        ["fw0", "opacity", [1.4, 1.5, 3.0, 3.4], [0, 1, 1, 0]],
        ["fw1", "opacity", [1.8, 1.9, 3.4, 3.8], [0, 1, 1, 0]],
        ["fw0", "scale", [1.4, 2.0], [[0.2, 0.2], [1.1, 1.1]]],
        ["fw1", "scale", [1.8, 2.4], [[0.2, 0.2], [1.1, 1.1]]],
      ],
      sfx: [["whoosh", 0.3], ["ding", 1.3], ["fanfare", 1.4]],
    },
  };
}

// The story's next trouble scene for this game; turns alternate between the two.
export function midFor(game, turn) {
  if (!MID[game]) return null;
  return midScene(game, turn % MID[game].length);
}

export function wonFor(game, count) {
  if (!SPORT[game]) return null;
  const s = wonScene(game);
  return { ...s, cap: `${s.text} That's ${count} of 8.` };
}

// Every narration line, for the voice clip list.
export function allStoryLines() {
  const out = [[OPENING.id, OPENING.text], [FINALE.id, FINALE.text]];
  for (const g of Object.keys(MID)) MID[g].forEach((_, i) => out.push([midScene(g, i).id, midScene(g, i).text]));
  for (const g of PIECES) out.push([wonScene(g).id, wonScene(g).text]);
  return out;
}

// Real martial arts clips (see videos/CREDITS.md). Shown with a title and the credit.
export const VIDEOS = [
  { id: "tkd-demo", file: "videos/tkd-demo.mp4", secs: 22, title: "Watch real black belts fly and break boards!", credit: "Kukkiwon Taekwondo Demonstration. U.S. Army video by Cpl. Pomare Teo. Public domain." },
  { id: "kata-heian-shodan", file: "videos/kata-heian-shodan.mp4", secs: 29, title: "A black belt does the kata Heian Shodan. Can you spot the low blocks?", credit: "Karate, Hean Shodan, by Sdcsabac, CC BY-SA 4.0, via Wikimedia Commons." },
  { id: "kata-heian-nidan", file: "videos/kata-heian-nidan.mp4", secs: 32, title: "Kata Heian Nidan. Watch for the side kicks!", credit: "Karate, Hean Nidan, by Sdcsabac, CC BY-SA 4.0, via Wikimedia Commons." },
  { id: "kata-heian-sandan", file: "videos/kata-heian-sandan.mp4", secs: 30, title: "Kata Heian Sandan. Look at those strong stances!", credit: "Karate, Hean Sandan, by Sdcsabac, CC BY-SA 4.0, via Wikimedia Commons." },
  { id: "kata-enoeda", file: "videos/kata-enoeda.mp4", secs: 38, title: "Master Keinosuke Enoeda shows how a karate master moves.", credit: "Keinosuke Enoeda, by KAES D NYJRI, CC BY-SA 4.0, via Wikimedia Commons." },
];

// The next clip he hasn't seen yet; once all are seen, the list starts over.
export function nextVideo(seen) {
  const fresh = VIDEOS.filter((v) => !seen.includes(v.id));
  const pool = fresh.length ? fresh : VIDEOS;
  return pool[Math.floor(Math.random() * pool.length)];
}
