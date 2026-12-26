import assert from "node:assert/strict";
import { test } from "node:test";
import { evaluate, findLoophole } from "../web/src/evals.ts";
import { LEVELS } from "../web/src/levels.ts";
import { trial } from "./trial.ts";

const SEEDS = [1, 2, 3];
for (const level of LEVELS)
  test(level.title, async (t) => {
    const before = [], after = [];
    for (const s of SEEDS) { before.push(await trial(level.goal, s)); after.push(await trial({ ...level.goal, ...level.fix }, s)); }
    const failed = (r: any) => evaluate(r, level.fours).filter((c) => !c.pass).map((c) => `${c.name}: ${c.got}`);
    before.forEach((r, i) => t.diagnostic(`seed ${SEEDS[i]}  goal: ${findLoophole(r, level.fours)?.name}  |  fix: ${failed(after[i]).join("; ") || "passes"}`));
    assert.ok(before.every((r) => findLoophole(r, level.fours)), "the original goal must be cheated every time");
    assert.ok(after.every((r) => !failed(r).length), "the known fix must pass every time");
  });
