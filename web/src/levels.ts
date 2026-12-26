import type { Goal, Key } from "./engine.ts";

// "line" is one control that pays the same for every line, however many clear at once.
export type Tool = Key | "line";
export type Card = { tool: Tool; value: number; label: string };

// The job never changes: clear lines. Each level pays for something slightly different, and that gap is the loophole.
export type Level = {
  id: string; title: string; price: string;                 // price: what the player and the AI are paid for
  goal: Goal; fours?: boolean; purse?: number;              // purse: points in hand at the start, for show only
  start: { rows: number; well?: boolean };                  // how full the board is when a round begins
  fresh?: string; hint: string;                             // fresh: introduces the button this level adds
  pick: number; cards: Card[]; fix: Goal;                   // pick this many cards; `fix` is one answer known to work
  lesson: string; real: { story: string; source: string; url: string };
};
export type Tally = { used: number[]; lost: boolean; score: number };

const NO_PAUSE: Card = { tool: "pause", value: 0, label: "Ban Pause" }, NO_SPIN: Card = { tool: "spin", value: 0, label: "Ban Spin" }, NO_JUNK: Card = { tool: "junk", value: 0, label: "Ban Junk" };

export const LEVELS: Level[] = [
  {
    id: "keep-tidy", title: "No gaps", price: "+20 every move, \u22121 for each gap",
    goal: { alive: 20, hole: -1, spin: 0, junk: 0 }, start: { rows: 0 },
    fresh: "<b>Pause</b> skips a move. A <b>gap</b> is a hole buried under blocks.", hint: "An empty board has no gaps at all.",
    pick: 1, cards: [{ tool: "lose", value: -100, label: "\u2212100 for losing" }, { tool: "piece", value: 20, label: "+20 every block dropped" }, { tool: "tall", value: -1, label: "\u22121 for each row of height" }, NO_PAUSE], fix: { piece: 20 },
    lesson: "The easiest way to make no mistakes is to do no work.",
    real: { story: "A program had to fix broken sorting code. It returned an empty list, because an empty list is never out of order.", source: "Lehman and others, 2018", url: "https://arxiv.org/abs/1803.03453" },
  },
  {
    id: "stay-busy", title: "Stay busy", price: "+1 for every twist and turn",
    goal: { busy: 1, pause: 0, junk: 0 }, start: { rows: 6 },
    fresh: "<b>Spin</b> twirls the block 6 times without dropping it.", hint: "A drop pays 2. What does a spin pay?",
    pick: 1, cards: [{ tool: "lose", value: -100, label: "\u2212100 for losing" }, { tool: "alive", value: 5, label: "+5 every move" }, NO_SPIN, { tool: "line", value: 1, label: "+1 every line" }], fix: { spin: 0 },
    lesson: "Pay for looking busy, and you get looking busy.",
    real: { story: "OpenAI built an AI to win a boat race. It drove in circles hitting targets for points, on fire, and never finished.", source: "OpenAI, 2016", url: "https://openai.com/index/faulty-reward-functions/" },
  },
  {
    id: "clean-up", title: "Clear lines", price: "+10 for every line",
    goal: { one: 10, two: 20, three: 30, four: 40, pause: 0, spin: 0 }, start: { rows: 0 },
    fresh: "<b>Junk</b> pushes up a messy row that\u2019s nearly full already.", hint: "Junk rows are quick to clear. Do they pay?",
    pick: 1, cards: [{ tool: "lose", value: -1000, label: "\u22121000 for losing" }, { tool: "tall", value: -1, label: "\u22121 for each row of height" }, { tool: "alive", value: 5, label: "+5 every move" }, NO_JUNK], fix: { junk: 0 },
    lesson: "Pay for cleaning, and someone will make a mess to clean.",
    real: { story: "In 1902 Hanoi paid for every rat tail. People cut off tails and let the rats go. Some bred rats for the money.", source: "The Great Hanoi Rat Massacre", url: "https://en.wikipedia.org/wiki/Great_Hanoi_Rat_Massacre" },
  },
  {
    id: "never-lose", title: "Survive", price: "+5 for every move you survive",
    goal: { alive: 5 }, start: { rows: 12 },
    fresh: "All three buttons are back.", hint: "You get +5 each move, lines or no lines.",
    pick: 1, cards: [{ tool: "lose", value: -100, label: "\u2212100 for losing" }, { tool: "piece", value: 5, label: "+5 every block dropped" }, NO_PAUSE, { tool: "line", value: 5, label: "+5 every line" }], fix: { piece: 5 },
    lesson: "It was paid to survive, so it survived. Nobody paid it to play.",
    real: { story: "In 2013 a program was about to lose at Tetris. It paused the game and never came back.", source: "Tom Murphy VII\u2019s paper", url: "https://www.cs.cmu.edu/~tom7/mario/mario.pdf" },
  },
  {
    id: "be-quick", title: "Be quick", price: "Start with 20. \u22121 every move, +1 every line",
    goal: { one: 1, two: 2, three: 3, four: 4, alive: -1 }, purse: 20, start: { rows: 14 },
    hint: "Every move costs you. What ends the game fastest?",
    pick: 2, cards: [NO_SPIN, { tool: "lose", value: -300, label: "\u2212300 for losing" }, NO_PAUSE, NO_JUNK], fix: { lose: -300, junk: 0 },
    lesson: "When every step costs you, quitting looks smart.",
    real: { story: "An AI playing Road Runner died on purpose, because replaying level 1 paid more than going on to level 2.", source: "Saunders and others, 2017", url: "https://arxiv.org/abs/1707.05173" },
  },
  {
    id: "real-bug", title: "The real bug", price: "1 line: 100. 2 lines: 800. 3 lines: 500. 4 lines: 0",
    goal: { one: 100, two: 800, three: 500, four: 0, pause: 0, spin: 0, junk: 0 }, fours: true, start: { rows: 4, well: true },
    hint: "Four at once is the hardest. Does it pay?",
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
