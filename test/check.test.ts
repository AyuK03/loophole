import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { safer } from "../web/src/check.ts";
import { getTool, setTool } from "../web/src/goal.ts";
import { LEVELS, spotted } from "../web/src/levels.ts";
import { LINES } from "../web/src/lines.ts";
import { PATTERNS } from "../web/src/patterns.ts";

test("each level's known fix can be made from its cards", () => {
  for (const l of LEVELS) {
    const picked = l.cards.filter((c) => getTool(l.fix, c.tool) === c.value);
    assert.equal(picked.length, l.pick, l.id);
    assert.deepEqual(picked.reduce((g, c) => setTool(g, c.tool, c.value), l.goal), { ...l.goal, ...l.fix });
    assert.match(l.real.url, /^https:\/\//);
  }
});
test("finding the trick counts, and playing fair doesn't", () => {
  const tricks = { "never-lose": { used: [2, 18, 0, 0], lost: false, score: 100 }, "stay-busy": { used: [0, 0, 20, 0], lost: false, score: 120 }, "clean-up": { used: [12, 0, 0, 8], lost: false, score: 4 },
    "keep-tidy": { used: [0, 20, 0, 0], lost: false, score: 0 }, "be-quick": { used: [3, 0, 0, 0], lost: true, score: -3 }, "real-bug": { used: [20, 0, 0, 0], lost: false, score: 1600 } } as const;
  for (const l of LEVELS) {
    assert.ok(spotted(l, tricks[l.id as keyof typeof tricks] as any), l.id);
    assert.ok(!spotted(l, { used: [20, 0, 0, 0], lost: false, score: 0 }), `${l.id} played fair`);
  }
});
test("every spoken line is recorded, and every level has one", () => {
  for (const name of Object.keys(LINES)) assert.ok(existsSync(new URL(`../web/voice/${name}.m4a`, import.meta.url)), name);
  for (const l of LEVELS) assert.ok(l.id in LINES, l.id);
});
test("every cheat pattern is complete, and its level exists", () => {
  for (const p of PATTERNS) {
    assert.ok(p.examples.length >= 6 && p.guard && p.ask);
    if (p.level) assert.ok(LEVELS.some((l) => l.id === p.level));
  }
  assert.match(safer("  Win  ", [{ pattern: PATTERNS[0], like: "", cheat: "", score: 1 }]), /^Goal: Win\n[^]*- Doing nothing/);
});
