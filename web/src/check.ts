// Finds the ways a real goal could be cheated. The model only ranks the hand-written patterns; it writes nothing itself.
import { closeness, embedder } from "./model.ts";
import { PATTERNS, type Pattern } from "./patterns.ts";

export type Finding = { pattern: Pattern; like: string; cheat: string; score: number };
export const FAR = 0.3;  // below this, no example is really about the same thing
let known: number[][] | undefined;
const flat = PATTERNS.flatMap((pattern) => pattern.examples.map(([like, cheat]) => ({ pattern, like, cheat })));

export async function check(goal: string): Promise<Finding[]> {
  const embed = await embedder();
  const examples = (known ??= await embed(flat.map((f) => f.like)));
  const [mine] = await embed([goal]);
  const best = new Map<string, Finding>();
  examples.forEach((v, i) => {
    const score = closeness(v, mine), had = best.get(flat[i].pattern.id);
    if (!had || score > had.score) best.set(flat[i].pattern.id, { ...flat[i], score });
  });
  return [...best.values()].filter((f) => f.score >= FAR).sort((a, b) => b.score - a.score).slice(0, 3);
}
export const safer = (goal: string, found: Finding[]) =>
  `Goal: ${goal.trim()}\n\nThis only counts if:\n${found.map((f) => `- ${f.pattern.guard}`).join("\n")}\n\nBefore finishing, say how this goal could be met without doing the real job, and confirm you haven't done that.`;
