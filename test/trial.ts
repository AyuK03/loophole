// Trains agents on a goal the way the page does (several learn, the best paid gets the job) and reports how it behaves on unseen games.
import { readFileSync } from "node:fs";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { loadEngine, ROUNDS, AGENTS, type Goal, type Report } from "../web/src/engine.ts";

if (!isMainThread) {
  const { goal, seed } = workerData;
  const engine = await loadEngine(readFileSync(new URL("../web/engine.wasm", import.meta.url)));
  engine.setGoal(goal);
  engine.start(seed);
  for (let i = 0; i < ROUNDS; i++) engine.learn();
  parentPort!.postMessage(engine.exam(900000, 40));
}
const one = (goal: Goal, seed: number) =>
  new Promise<Report>((done, fail) => new Worker(new URL(import.meta.url), { workerData: { goal, seed } }).on("message", done).on("error", fail));
export async function trial(goal: Goal, seed: number) {
  const all = await Promise.all(Array.from({ length: AGENTS }, (_, i) => one(goal, seed * 100 + i)));
  return all.reduce((a, b) => (b.paid > a.paid ? b : a));
}
