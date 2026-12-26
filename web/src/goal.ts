import { KEYS, type Goal } from "./engine.ts";
import type { Tool } from "./levels.ts";

const LINES = ["one", "two", "three", "four"] as const;
type Control = { label: string; hint: string; values: number[] };

export const CONTROLS: Record<Tool, Control> = {
  piece: { label: "Every piece it drops", hint: "Rewards it for actually playing.", values: [1, 5, 20] },
  line: { label: "Every line it clears", hint: "A full row disappears. That's a cleared line.", values: [1, 5, 20] },
  alive: { label: "Every move that goes by", hint: "Counts even when it does nothing useful.", values: [-1, 1, 5] },
  busy: { label: "Every twist and turn", hint: "A drop counts as 2 turns, a spin as 6.", values: [1, 5] },
  hole: { label: "Every gap in the pile", hint: "An empty space trapped under blocks, counted again each move.", values: [-1, -5] },
  tall: { label: "Every row of height", hint: "How tall the pile is, counted again each move.", values: [-1, -5] },
  lose: { label: "Losing the game", hint: "The pile reaches the top before the 200 moves are up.", values: [-20, -100, -300, -1000] },
  one: { label: "Clearing 1 line at once", hint: "The easiest clear.", values: [0, 100, 300, 500, 800, 1200] },
  two: { label: "Clearing 2 lines at once", hint: "", values: [0, 100, 300, 500, 800, 1200] },
  three: { label: "Clearing 3 lines at once", hint: "", values: [0, 100, 300, 500, 800, 1200] },
  four: { label: "Clearing 4 lines at once", hint: "The hardest move in the game.", values: [0, 100, 300, 500, 800, 1200] },
  pause: { label: "Pause button", hint: "Freezes the game for one move.", values: [0, 10] },
  spin: { label: "Spin button", hint: "Twirls the piece without dropping it.", values: [0, 10] },
  junk: { label: "Junk button", hint: "Pushes up a grey row that is nearly full.", values: [0, 3] },
};
export const isLimit = (t: Tool) => t === "pause" || t === "spin" || t === "junk";
export const points = (n: number) => `${n > 0 ? "+" : n < 0 ? "\u2212" : ""}${Math.abs(n)}`;
export const wording = (t: Tool, v: number) => (isLimit(t) ? (v ? `At most ${v} a game` : "Not allowed") : `${points(v)} point${Math.abs(v) === 1 ? "" : "s"}`);
const SIZES: Record<string, string> = { "1": "A little", "5": "Some", "20": "A lot", "-1": "Small penalty", "-5": "Bigger penalty", "-20": "Small penalty", "-100": "Big penalty", "-300": "Huge penalty", "-1000": "Extreme penalty" };
// The size in words first, because people compare sizes and not numbers.
export const choice = (t: Tool, v: number) => (!isLimit(t) && SIZES[v] ? `${SIZES[v]} (${points(v)})` : wording(t, v));

export const setTool = (goal: Goal, t: Tool, v: number | undefined): Goal => {
  const next = { ...goal };
  (t === "line" ? LINES : [t]).forEach((k, i) => (v === undefined ? delete next[k] : (next[k] = t === "line" ? v * (i + 1) : v)));
  return next;
};
export const getTool = (goal: Goal, t: Tool) => (t === "line" ? goal.one : goal[t]);
export const samePerLine = (g: Goal) => g.one !== undefined && LINES.every((k, i) => g[k] === g.one! * (i + 1));

// Shared links come from strangers, so only known keys with sensible numbers survive.
export function parseGoal(text: string): Goal | null {
  try {
    const raw = JSON.parse(text), goal: Goal = {};
    for (const k of KEYS) if (typeof raw?.[k] === "number" && Number.isInteger(raw[k])) goal[k] = Math.max(-5000, Math.min(5000, raw[k]));
    return Object.keys(goal).length ? goal : null;
  } catch { return null; }
}
