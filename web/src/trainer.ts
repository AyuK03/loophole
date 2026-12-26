// Runs in a Web Worker: one agent, learning on its own.
import { loadEngine, ROUNDS } from "./engine.ts";

onmessage = async ({ data: { bytes, goal, seed } }) => {
  const engine = await loadEngine(bytes);
  engine.setGoal(goal);
  engine.start(seed);
  for (let round = 1; round <= ROUNDS; round++) {
    const tries = engine.tries(12);
    engine.learn();
    // Graded on games it has not trained on.
    postMessage({ round, tries, brain: engine.brain(), report: engine.exam(500000, round < ROUNDS ? 5 : 40) });
  }
};
