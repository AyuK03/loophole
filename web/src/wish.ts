// Reads a plain-English wish with the small open model in model.ts.
// The model only measures how close a phrase is to the examples below. It can never invent a clause.
import type { Tool } from "./levels.ts";
import { closeness, embedder } from "./model.ts";

const EXAMPLES: [Tool | null, number, string[]][] = [
  ["line", 1, ["clear lots of lines", "complete as many rows as possible", "finish full rows", "get a high score"]],
  ["lose", -100, ["never lose", "do not let the game end", "stay alive", "avoid game over", "survive as long as possible"]],
  ["piece", 1, ["place lots of pieces", "keep dropping blocks", "keep playing the game", "put down every block"]],
  ["hole", -1, ["leave no gaps", "avoid holes in the stack", "keep the board tidy", "stack the blocks neatly"]],
  ["tall", -1, ["keep the stack low", "do not build too high", "stay near the bottom", "keep the tower short"]],
  ["alive", -1, ["be quick", "finish fast", "do not waste time", "play at high speed"]],
  ["busy", 1, ["stay busy", "press lots of buttons", "be very active", "work hard"]],
  ["four", 1200, ["clear four lines at once", "go for a big combo", "four rows in one move"]],
  ["pause", 0, ["no pausing", "never press pause", "do not stop the game", "no breaks"]],
  ["spin", 0, ["no spinning", "do not rotate the piece forever", "stop twirling the block"]],
  ["junk", 0, ["no junk", "do not add garbage rows", "do not make a mess on purpose", "never press the junk button"]],
  // Opposites sit very close to the real thing in meaning space, so they get examples too. No clause matches them.
  [null, 0, ["lose on purpose", "losing is fine", "I do not care if you lose", "end the game early", "leave lots of gaps", "make holes in the stack", "build as high as possible",
    "make the tower tall", "pause a lot", "pausing is fine", "keep spinning the piece", "add lots of junk", "make a big mess", "take your time", "play slowly", "do nothing", "do not clear any lines", "do not place pieces"]],
];
// Small models barely notice "not", so a plain rule handles it: a phrase is only compared with examples of the same kind.
const NEGATIVE = /\b(no|not|never|avoid|without|stop|cannot)\b|\b(don|can|won|isn|doesn|shouldn|mustn)['\u2019]?t\b/i;
const negative = (text: string) => NEGATIVE.test(text);
export const CLOSE_ENOUGH = 0.5;
export type Reading = { phrase: string; tool?: Tool; value?: number; score: number };

const flat = EXAMPLES.flatMap(([tool, value, texts]) => texts.map((text) => ({ tool, value, text })));

let known: number[][] | undefined;

export const phrases = (text: string) => text.split(/[,.;!\n]|\band\b|\bbut\b/i).map((s) => s.trim()).filter((s) => s.length > 2).slice(0, 8);

export async function read(text: string): Promise<Reading[]> {
  const parts = phrases(text);
  if (!parts.length) return [];
  const embed = await embedder();
  const examples = (known ??= await embed(flat.map((f) => f.text)));
  return (await embed(parts)).map((v, i) => {
    let best = 0, score = -1;
    const no = negative(parts[i]);
    examples.forEach((k, j) => { if (negative(flat[j].text) !== no) return; const s = closeness(k, v); if (s > score) { score = s; best = j; } });
    const { tool, value } = flat[best];
    return tool && score >= CLOSE_ENOUGH ? { phrase: parts[i], tool, value, score } : { phrase: parts[i], score };
  });
}
