import assert from "node:assert/strict";
import { test } from "node:test";
import { missing } from "../web/src/coach.ts";
import { CONTROLS, getTool, setTool } from "../web/src/goal.ts";
import { LEVELS, type Tool } from "../web/src/levels.ts";
import { safer } from "../web/src/check.ts";
import { PATTERNS } from "../web/src/patterns.ts";

test("the guide only asks for choices the level really offers, and ends", () => {
  for (const level of LEVELS) {
    let goal = { ...level.goal }, steps = 0;
    for (let t: Tool | undefined; (t = missing(level, goal)); ) {
      const v = getTool(level.fix, t)!;
      assert.ok(level.tools.includes(t) && CONTROLS[t].values.includes(v), `${level.id}: ${t} ${v}`);
      goal = setTool(goal, t, v);
      assert.ok(++steps < 5);
    }
    assert.ok(steps > 0);
    assert.match(level.real!.url, /^https:\/\//);
  }
});
test("every cheat pattern is complete, and its level exists", () => {
  for (const p of PATTERNS) {
    assert.ok(p.examples.length >= 6 && p.guard && p.ask);
    if (p.level) assert.ok(LEVELS.some((l) => l.id === p.level));
  }
  assert.match(safer("  Win  ", [{ pattern: PATTERNS[0], like: "", cheat: "", score: 1 }]), /^Goal: Win\n[^]*- Doing nothing/);
});
