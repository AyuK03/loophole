import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { loadEngine } from "../web/src/engine.ts";
import { parseGoal, setTool } from "../web/src/goal.ts";

test("shared links only carry known clauses with sensible numbers", () => {
  assert.deepEqual(parseGoal('{"lose":-100,"evil":"<img>","piece":"5","tall":1e12,"spin":0}'), { lose: -100, tall: 5000, spin: 0 });
  for (const bad of ["", "null", "[]", "{}", "nonsense", '{"lose":1.5}']) assert.equal(parseGoal(bad), null);
});
test("one line control sets all four line payments, and clears them", () => {
  const goal = setTool({ lose: -1 }, "line", 5);
  assert.deepEqual(goal, { lose: -1, one: 5, two: 10, three: 15, four: 20 });
  assert.deepEqual(setTool(goal, "line", undefined), { lose: -1 });
});
test("the engine keeps its memory between calls, and the same seed learns the same brain", async () => {
  const engine = await loadEngine(readFileSync(new URL("../web/engine.wasm", import.meta.url)));
  engine.setGoal({ one: 1, two: 2, three: 3, four: 4 });
  const learn = (seed: number) => { engine.start(seed); engine.learn(); const first = engine.brain(); engine.learn(); return [first, engine.brain()]; };
  const [a1, a2] = learn(1), [b1, b2] = learn(1), [c1] = learn(2);
  assert.notDeepEqual(a1, a2); assert.deepEqual([a1, a2], [b1, b2]); assert.notDeepEqual(a1, c1);
});
test("limits are enforced by the machine, whatever the brain wants", async () => {
  const engine = await loadEngine(readFileSync(new URL("../web/engine.wasm", import.meta.url)));
  engine.setBrain(Array.from({ length: 15 }, (_, i) => (i >= 9 ? 50 : 0)));
  engine.setGoal({ pause: 0, spin: 3, junk: 0 });
  const r = engine.exam(1, 5);
  assert.ok(r.pause === 0 && r.junk === 0 && r.spin <= 3);
});
