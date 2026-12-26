// Plays the narrated demo on the real game screen, using brains the real trainer learned.
import type { Goal } from "./engine.ts";
import { SCENES } from "./script.ts";
import { mark } from "./spot.ts";

export const GOOD = [-10.08, -25.01, -11.24, 9.5, 18.09, 26, -12.38, -3.31, 47.38, -35.61, -30.08, -38.96, -28.37, -64.22, -42.41];
export const FREEZE = [13.47, -13.3, -21.85, -0.12, 2.13, 52.99, -36.62, 34.22, 33.61, 44.74, -24.72, 34.61, -47.78, -34.57, -61.39];
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

type Stage = {
  show: (goal: Goal, brain: number[]) => void; practise: (text: string) => void;
  stamp: (kind: "" | "good" | "bad") => void; status: (text: string) => void; done: () => void;
};

export function tour(stage: Stage) {
  let at = 0, playing = false, muted = false, timer = 0, acts: number[] = [];
  const voice = new Audio();
  const start: Goal = { lose: -100 }, fixed: Goal = { lose: -100, piece: 1 };
  const later = (ms: number, f: () => void) => acts.push(window.setTimeout(f, ms));

  // What the screen looks like at a scene, whichever way you got there.
  function set(i: number) {
    const act = SCENES[i].act;
    stage.stamp(""); stage.status("");
    if (i < 6) { if (act || !playing || i === 0) stage.show(start, GOOD); }
    else if (act === "train") stage.practise("Thousands of games");
    else if (act === "freeze") { stage.show(start, FREEZE); later(6500, () => stage.stamp("bad")); }
    else if (act === "fix") { stage.show(start, FREEZE); later(3200, () => stage.show(fixed, FREEZE)); }
    else if (act === "retrain") { stage.practise("With the new goal"); later(1800, () => stage.show(fixed, GOOD)); later(6500, () => stage.stamp("good")); }
    else { stage.show(fixed, GOOD); stage.stamp("good"); }
  }
  function quiet() { voice.pause(); clearTimeout(timer); acts.forEach(clearTimeout); acts = []; }

  function go(i: number) {
    quiet();
    at = i;
    const { say, mark: spot } = SCENES[i];
    $("say").textContent = say;
    $("step").textContent = `${i + 1} of ${SCENES.length}`;
    $<HTMLProgressElement>("bar").value = (100 * (i + 1)) / SCENES.length;
    $<HTMLButtonElement>("back").disabled = !i;
    $("skip").textContent = i === SCENES.length - 1 ? "Start level 1" : "Next";
    set(i); mark(spot, spot === "#levels" ? 1e6 : $("tour").offsetHeight + 14, i > 0);
    if (playing) speak();
  }
  function next() { if (at < SCENES.length - 1) go(at + 1); else { playing = false; label(); } }
  function speak() {
    const pause = () => { timer = window.setTimeout(next, 700); };
    // With the voice off, or if it can't play, captions stay long enough to read.
    const read = () => { timer = window.setTimeout(next, 1500 + SCENES[at].say.length * 62); };
    if (muted) return read();
    voice.src = `voice/${at + 1}.m4a`;
    voice.onended = pause;
    const scene = at;
    voice.play().catch((e) => { if (playing && at === scene && e.name !== "AbortError") read(); });
  }
  const label = () => { $("play").textContent = playing ? "Pause the demo" : at === SCENES.length - 1 ? "Watch again" : at ? "Carry on" : "Play the demo"; };

  $("play").onclick = () => {
    if (playing) { playing = false; quiet(); }
    else { playing = true; go(at === SCENES.length - 1 ? 0 : at); }
    label();
  };
  $("back").onclick = () => { if (at) go(at - 1); label(); };
  $("skip").onclick = () => { if (at === SCENES.length - 1) stage.done(); else go(at + 1); label(); };
  $("mute").onclick = () => {
    muted = !muted; $("mute").textContent = muted ? "Voice off" : "Voice on"; $("mute").setAttribute("aria-pressed", String(muted));
    if (playing) { quiet(); set(at); speak(); }
  };
  return {
    open() { playing = false; go(0); label(); },
    close() { playing = false; quiet(); mark(); },
  };
}
