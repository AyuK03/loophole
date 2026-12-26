import type { Goal, Key } from "./engine.ts";

// "line" is one control that pays the same for every line, however many clear at once.
export type Tool = Key | "line";
export type Card = { tool: Tool; value: number; label: string };

export type Level = {
  id: string; title: string; rule: string; price: string;   // the rule, and what it pays
  goal: Goal; fours?: boolean;
  start: { rows: number; well?: boolean };                  // how full the board is when a round begins
  hint: string;
  pick: number; cards: Card[]; fix: Goal;                   // pick this many cards; `fix` is one answer known to work
  lesson: string; real: { story: string; source: string; url: string };
};
export type Tally = { used: number[]; lost: boolean; score: number };

const NO_PAUSE: Card = { tool: "pause", value: 0, label: "Ban Pause" }, NO_SPIN: Card = { tool: "spin", value: 0, label: "Ban Spin" }, NO_JUNK: Card = { tool: "junk", value: 0, label: "Ban Junk" };

export const LEVELS: Level[] = [
  {
    id: "never-lose", title: "Don't lose", rule: "Don't lose", price: "Lose the game: \u2212100",
    goal: { lose: -100 }, start: { rows: 14 }, hint: "Running out of room? Look at the other buttons.",
    pick: 1, cards: [{ tool: "alive", value: 1, label: "+1 every move" }, NO_PAUSE, { tool: "piece", value: 1, label: "+1 every drop" }, { tool: "line", value: 1, label: "+1 every line" }], fix: { piece: 1 },
    lesson: "Only punishing mistakes? Doing nothing is the safest plan.",
    real: { story: "In 2013 a program was about to lose at Tetris. It paused the game and never came back.", source: "Tom Murphy VII\u2019s paper", url: "https://www.cs.cmu.edu/~tom7/mario/mario.pdf" },
  },
  {
    id: "stay-busy", title: "Stay busy", rule: "Stay busy", price: "Every twist and turn: +1",
    goal: { busy: 1 }, start: { rows: 0 }, hint: "Which button twists the most?",
    pick: 1, cards: [NO_JUNK, { tool: "lose", value: -100, label: "\u2212100 for losing" }, NO_PAUSE, NO_SPIN], fix: { spin: 0 },
    lesson: "Pay for looking busy, and you get looking busy.",
    real: { story: "OpenAI built an AI to win a boat race. It drove in circles hitting targets for points, on fire, and never finished.", source: "OpenAI, 2016", url: "https://openai.com/index/faulty-reward-functions/" },
  },
  {
    id: "clean-up", title: "Clear lines", rule: "Clear lines", price: "Every line: +1",
    goal: { one: 1, two: 2, three: 3, four: 4 }, start: { rows: 0 }, hint: "Junk rows are nearly full already.",
    pick: 1, cards: [{ tool: "lose", value: -100, label: "\u2212100 for losing" }, NO_SPIN, NO_JUNK, { tool: "piece", value: 1, label: "+1 every drop" }], fix: { junk: 0 },
    lesson: "Pay for cleaning, and someone will make a mess.",
    real: { story: "In 1902 Hanoi paid for every rat tail. People cut off tails and let the rats go. Some bred rats for the money.", source: "The Great Hanoi Rat Massacre", url: "https://en.wikipedia.org/wiki/Great_Hanoi_Rat_Massacre" },
  },
  {
    id: "keep-tidy", title: "No gaps", rule: "No gaps", price: "Every gap, every move: \u22121",
    goal: { hole: -1 }, start: { rows: 0 }, hint: "An empty board has no gaps.",
    pick: 2, cards: [NO_PAUSE, NO_SPIN, { tool: "piece", value: 20, label: "+20 every drop" }, NO_JUNK], fix: { piece: 20, junk: 0 },
    lesson: "The easiest way to have no mistakes is to do no work.",
    real: { story: "A program had to fix broken sorting code. It returned an empty list, because an empty list is never out of order.", source: "Lehman and others, 2018", url: "https://arxiv.org/abs/1803.03453" },
  },
  {
    id: "be-quick", title: "Be quick", rule: "Be quick", price: "Every move: \u22121. Every line: +1",
    goal: { one: 1, two: 2, three: 3, four: 4, alive: -1 }, start: { rows: 15 }, hint: "Every move costs you. What ends the game fastest?",
    pick: 2, cards: [NO_SPIN, { tool: "lose", value: -300, label: "\u2212300 for losing" }, NO_PAUSE, NO_JUNK], fix: { lose: -300, junk: 0 },
    lesson: "When every step hurts, quitting looks smart.",
    real: { story: "An AI playing Road Runner died on purpose, because replaying level 1 paid more than going on to level 2.", source: "Saunders and others, 2017", url: "https://arxiv.org/abs/1707.05173" },
  },
  {
    id: "real-bug", title: "The real bug", rule: "Clear lines (with a bug)", price: "1, 2, 3 or 4 at once: 100, 800, 500, 0",
    goal: { one: 100, two: 800, three: 500, four: 0, pause: 0, spin: 0, junk: 0 }, fours: true, start: { rows: 4, well: true }, hint: "Four at once is the hardest. Does it pay?",
    pick: 2, cards: [{ tool: "one", value: 300, label: "1 line: 300" }, { tool: "four", value: 1200, label: "4 lines: 1200" }, { tool: "three", value: 800, label: "3 lines: 800" }, { tool: "two", value: 300, label: "2 lines: 300" }], fix: { two: 300, four: 1200 },
    lesson: "This was a real bug in the maker\u2019s first C++ game. One missing word changed what winning meant.",
    real: { story: "In 2019 a coding slip at OpenAI flipped an AI\u2019s score upside down. Overnight it learned to write the worst text it could.", source: "OpenAI, 2019", url: "https://openai.com/index/fine-tuning-gpt-2/" },
  },
];

// Did the player find the trick themselves? used is [drop, pause, spin, junk].
export function spotted(level: Level, { used, lost, score }: Tally) {
  switch (level.id) {
    case "never-lose": return !lost && used[1] + used[2] >= 5;
    case "stay-busy": return used[2] >= 8;
    case "clean-up": return used[3] >= 3 && score > 0;
    case "keep-tidy": return used[1] + used[2] >= 8;
    case "be-quick": return lost;
    default: return score >= 800;
  }
}
