// Several agents learn separately, each in its own worker, and the best paid one gets the job.
import { AGENTS, ROUNDS, type Goal, type Report } from "./engine.ts";

export type Step = { round: number; tries: number[][]; brain: number[]; report: Report };

export function learn(bytes: BufferSource, goal: Goal, onRound: (best: Step[], round: number, team: Step[]) => void, onError: () => void, pace = 130) {
  const runs: Step[][] = Array.from({ length: AGENTS }, () => []), first = Math.floor(Math.random() * 1e6);
  let shown = 0;
  const workers = runs.map((run, i) => {
    const w = new Worker(new URL("trainer.js", import.meta.url), { type: "module" });
    w.onerror = () => { stop(); onError(); };
    w.onmessage = ({ data }: MessageEvent<Step>) => { run.push(data); };
    w.postMessage({ bytes, goal, seed: first + i });
    return w;
  });
  // Learning often takes about a second, so rounds are shown at a pace people can follow.
  const ticker = setInterval(() => {
    if (Math.min(...runs.map((r) => r.length)) === shown) return;
    const round = ++shown;
    const best = runs.reduce((a, b) => (b[round - 1].report.paid > a[round - 1].report.paid ? b : a)).slice(0, round);
    if (round === ROUNDS) stop();
    onRound(best, round, runs[0]);
  }, pace);
  function stop() { clearInterval(ticker); workers.forEach((w) => w.terminate()); }
  return stop;
}
