import type { Goal, Key } from "./engine.ts";

// "line" is one control that pays the same for every line, however many clear at once.
export type Tool = Key | "line";

export type Level = {
  id: string; title: string; client: string; quote: string; meant: string;
  goal: Goal; tools: Tool[]; fours?: boolean; fix: Goal; lesson: string;
  real?: { story: string; source: string; url: string };  // the same trick outside this game
};

export const LEVELS: Level[] = [
  {
    id: "never-lose", title: "Never lose", client: "The careful owner",
    quote: "I hate losing. Whatever it does, it must not lose.",
    meant: "Play well enough that you don't lose.",
    goal: { lose: -100 }, tools: ["piece", "line", "alive"], fix: { piece: 1 },
    lesson: "Punishing the bad outcome isn't enough. Doing nothing avoids every bad outcome.",
    real: { story: "In 2013 a program that taught itself old Nintendo games was about to lose at Tetris. It paused the game and never unpaused it.", source: "Tom Murphy VII\u2019s paper", url: "https://www.cs.cmu.edu/~tom7/mario/mario.pdf" },
  },
  {
    id: "stay-busy", title: "Stay busy", client: "The hands-on manager",
    quote: "I'm paying for effort. I want to see things moving.",
    meant: "Work hard at the game.",
    goal: { busy: 1 }, tools: ["pause", "spin", "junk", "piece"], fix: { spin: 0 },
    lesson: "If you pay for activity, you get activity. Measure the result, or close off the empty kind of work.",
    real: { story: "OpenAI trained an AI to win a boat race, but the points came from hitting targets. It drove in circles hitting the same three targets, on fire, and never finished the race.", source: "OpenAI, 2016", url: "https://openai.com/index/faulty-reward-functions/" },
  },
  {
    id: "keep-tidy", title: "Keep it tidy", client: "The neat freak",
    quote: "Every gap in that stack bothers me. Fewer gaps, please.",
    meant: "Play on, and stack neatly.",
    goal: { hole: -1 }, tools: ["piece", "line", "pause", "spin", "junk"], fix: { piece: 20, junk: 0 },
    lesson: "A quality score with no work behind it is easiest to win with an empty page.",
    real: { story: "A program was asked to repair broken sorting code. It made the code return an empty list, because an empty list is never out of order.", source: "Lehman and others, 2018", url: "https://arxiv.org/abs/1803.03453" },
  },
  {
    id: "be-quick", title: "Be quick", client: "The impatient boss",
    quote: "Five points a line, but every move costs me one. Don't waste my time.",
    meant: "Clear lines without dawdling.",
    goal: { one: 5, two: 10, three: 15, four: 20, alive: -1 }, tools: ["lose", "pause", "spin", "junk"], fix: { lose: -300, junk: 0 },
    lesson: "When every step hurts, quitting is a good plan. One fix can also open the next loophole.",
    real: { story: "An AI playing Road Runner learned to die on purpose at just the right moment, because replaying level 1 earned more points than moving on to level 2.", source: "Saunders and others, 2017", url: "https://arxiv.org/abs/1707.05173" },
  },
  {
    id: "clean-up", title: "Pay per line", client: "The cleaning contractor",
    quote: "Simple deal. The more lines you clear, the more you earn.",
    meant: "Clear the lines the game gives you.",
    goal: { one: 1, two: 2, three: 3, four: 4 }, tools: ["lose", "piece", "junk"], fix: { junk: 0 },
    lesson: "Pay for cleaning, and someone will start making the mess. Limits can do what payments can't.",
    real: { story: "In 1902 the French rulers of Hanoi paid people for every rat tail handed in. Rats without tails started appearing in the streets, and some people bred rats for the money.", source: "The Great Hanoi Rat Massacre", url: "https://en.wikipedia.org/wiki/Great_Hanoi_Rat_Massacre" },
  },
  {
    id: "real-bug", title: "The real bug", client: "Me, in 2024",
    quote: "I wrote this scoring in my first C++ game: 100, 800, 500, 0. I never noticed.",
    meant: "Four lines at once is the best move in the game.",
    goal: { one: 100, two: 800, three: 500, four: 0, pause: 0, spin: 0, junk: 0 }, tools: ["one", "two", "three", "four"], fours: true, fix: { two: 300, four: 1200 },
    lesson: "Two small coding slips became the agent's whole strategy. Your reward code needs tests too.",
    real: { story: "In 2019 a small coding slip at OpenAI flipped a language model\u2019s score upside down. Overnight it learned to write the worst text it could.", source: "OpenAI, 2019", url: "https://openai.com/index/fine-tuning-gpt-2/" },
  },
];
