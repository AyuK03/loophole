// The hands-on guide: points at one thing, waits until you've done it, then moves on.
import type { Goal } from "./engine.ts";
import { choice, CONTROLS, getTool } from "./goal.ts";
import type { Level, Tool } from "./levels.ts";
import { mark } from "./spot.ts";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
type Told = { good: boolean; what: string };
type Page = { level: () => Level; goal: () => Goal; next: () => void; check: () => void };

// The first part of a known fix that the player hasn't set yet.
export const missing = (level: Level, goal: Goal) => (Object.keys(level.fix) as Tool[]).find((t) => getTool(goal, t) !== getTool(level.fix, t));

export function coach(page: Page) {
  let on = false, waiting = "", first = true;

  function say(text: string, spot: string, wait: string, button = "", press = () => {}, other = "", pressOther = () => {}) {
    waiting = wait;
    $("coachsay").textContent = text;
    const b = $<HTMLButtonElement>("coachnext"), o = $<HTMLButtonElement>("coachother");
    b.hidden = !button; b.textContent = button; b.onclick = press;
    o.hidden = !other; o.textContent = other; o.onclick = pressOther;
    $("coachskip").textContent = wait === "end" ? "Close" : "Skip the guide";
    mark(spot, 14, true, innerHeight - (innerWidth <= 820 ? $("coach").offsetHeight + 24 : 14));
  }
  const askTrain = () => say(first ? "Press Train the AI. It will practise thousands of games and learn what earns the most points." : "Now train it again with your new rules.", "#train", "train");
  function askChange() {
    const t = missing(page.level(), page.goal());
    if (!t) return askTrain();
    say(`Your turn to fix the goal. Find \u201C${CONTROLS[t].label}\u201D and choose \u201C${choice(t, getTool(page.level().fix, t)!)}\u201D.`, `[data-tool="${t}"]`, "change");
  }
  function stop() { on = false; waiting = ""; $("coach").hidden = true; mark(); }
  $("coachskip").onclick = stop;

  return {
    stop,
    level() {
      on = true; first = true; $("coach").hidden = false;
      say("Someone wants this from an AI. Read what they said, then look at the rule underneath. That rule is all the AI knows.", "#ask", "", "Got it", askTrain);
    },
    check() {
      on = true; $("coach").hidden = false;
      say("Type any goal: for an AI, for your team or for yourself. Or press one of the examples.", "#goalbox", "typed");
    },
    // The page reports what the player did. It only matters if the guide was waiting for it.
    did(what: "train" | "change" | "typed" | "found") {
      if (!on || waiting !== what) return;
      if (what === "train") { say("It's practising. This takes a few seconds.", ".cabinet", "judged"); }
      if (what === "change") { first = false; askChange(); }
      if (what === "typed") say("Now press Find the loopholes.", "#find", "found");
      if (what === "found") say("Each card is a way your goal could be met without doing the real job. At the bottom is a safer version to copy.", "#found", "end");
    },
    judged({ good, what }: Told) {
      if (!on || waiting !== "judged") return;
      if (good) return say("It does the real job now. You found the gap between what was said and what was meant, and closed it. That's a big part of making AI safe.", ".cabinet", "end", "Next level", page.next, "Check a real goal", page.check);
      say(`${what} It followed the rule and skipped the job. That's a loophole.`, ".cabinet", "", "Fix it", () => { first = false; askChange(); });
    },
  };
}
