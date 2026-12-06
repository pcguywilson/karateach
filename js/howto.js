// How to play each game. Shown on the TV and spoken (audio/en/howto-<id>.mp3) before
// the first question.
export const HOWTO = {
  soccer: "Soccer penalty kicks! A word pops up on the TV. Find the tile with the right answer, then say or tap its number or direction to shoot. Get it right to score a goal!",
  boards: "Board breaking! Four answers show up. Say or tap the number of the right one to break the board with a big kihap!",
  baseball: "Baseball batting! Tell what the word means to hit a home run. In voice mode, say it out loud. In tap mode, pick from four answers.",
  basketball: "Basketball free throws! Four answers show up. Say or tap the number or direction of the right one to shoot a basket.",
  kart: "Go-kart race! Four answers show up. Say or tap the number of the right one to get a speed boost and pass the penguin.",
  sumo: "Sumo push! Four answers show up. Pick the right one to push your opponent out of the ring.",
  dodgeball: "Dodgeball! Four answers show up. Pick the right one fast to dodge the ball!",
  ninja: "Ninja stars! Four meanings sit on the board. A Korean or Japanese word pops up. Say or tap the meaning that matches to throw a star. Match them all!",
  revenge: "Revenge round! These are the words you missed. Get them right this time!",
  boss: "Boss battle! Sensei Grumbles is here. Every right answer knocks off some of his health. Be quick, the timer is shorter!",
};

export function howtoClip(id) {
  return `audio/en/howto-${id}.mp3`;
}
