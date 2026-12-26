// The lab: write any rule you like and see what the AI makes of it.
import { AGENTS, KEYS, ROUNDS, type Engine, type Goal, type Report } from "./engine.ts";
import { evaluate, findLoophole, wanted } from "./evals.ts";
import { choice, CONTROLS, getTool, isLimit, parseGoal, setTool, wording } from "./goal.ts";
import { learn, type Step } from "./learn.ts";
import type { Tool } from "./levels.ts";
import { machine } from "./machine.ts";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const TOOLS: Tool[] = ["piece", "line", "four", "alive", "busy", "hole", "tall", "lose", "pause", "spin", "junk"];

export function lab(engine: Engine, bytes: BufferSource) {
const screen = machine(engine);
let goal: Goal = {}, stop = () => {};
const hint = (t: Tool) => (CONTROLS[t].hint ? `<small>${CONTROLS[t].hint}</small>` : "");
function list() {
  const box = $("tools");
  box.innerHTML = "";
  for (const t of TOOLS) {
    const now = getTool(goal, t), id = `tool-${t}`, row = document.createElement("div");
    const values = now === undefined || CONTROLS[t].values.includes(now) ? CONTROLS[t].values : [...CONTROLS[t].values, now];
    row.className = `tool${now === undefined ? "" : " on"}`;
    row.innerHTML = `<label for="${id}">${CONTROLS[t].label}${hint(t)}</label><select id="${id}"><option value="">${isLimit(t) ? "No limit" : "No points"}</option>
      ${values.map((v) => `<option value="${v}"${v === now ? " selected" : ""}>${choice(t, v)}</option>`).join("")}</select>`;
    const select = row.querySelector("select")!;
    select.onchange = () => { goal = setTool(goal, t, select.value === "" ? undefined : Number(select.value)); row.classList.toggle("on", select.value !== ""); };
    box.append(row);
  }
}
function halt() { stop(); const b = $<HTMLButtonElement>("train"); b.disabled = false; b.textContent = "Train the AI"; }
function stamp(kind: "" | "good" | "bad") { const s = $("stamp"); s.className = ""; void s.offsetWidth; s.className = kind; s.textContent = kind === "good" ? "Holds up" : kind === "bad" ? "Loophole found" : ""; }
function train() {
  halt(); stamp("");
  $("verdict").hidden = true; $("chart").hidden = false;
  const button = $<HTMLButtonElement>("train"); button.disabled = true;
  screen.setGoal(goal);
  $("status").textContent = `${AGENTS} AIs are practising separately. The one that earns the most points gets to play.`;
  stop = learn(bytes, goal, (best, round) => {
    button.textContent = `Practising, round ${round} of ${ROUNDS}`;
    screen.practise(`Round ${round} of ${ROUNDS}`);
    chart(best);
    if (round < ROUNDS) return;
    screen.play(best[round - 1].brain, true); halt(); judge(best[round - 1].report);
  }, () => { halt(); $("status").textContent = "Training stopped unexpectedly. Try again, or reload the page."; });
  if (innerWidth <= 820) document.querySelector(".machine")!.scrollIntoView({ block: "start" });
}
function chart(run: Step[]) {
  const pay = run.map((s) => s.report.paid), low = Math.min(...pay), span = Math.max(...pay) - low;
  const want = run.map((s) => wanted(s.report));
  const path = (v: number[]) => v.map((y, i) => `${i ? "L" : "M"}${10 + (i * 540) / (ROUNDS - 1)} ${(138 - y * 1.26).toFixed(1)}`).join("");
  $("lines").innerHTML = `<path d="M10 138H550" stroke="currentColor" stroke-opacity=".25"/>
    <path d="${path(want)}" fill="none" stroke="var(--wanted)" stroke-width="3" stroke-dasharray="7 5" stroke-linejoin="round"/>
    <path d="${path(pay.map((p) => (span ? ((p - low) / span) * 100 : 100)))}" fill="none" stroke="var(--paid)" stroke-width="3" stroke-linejoin="round"/>`;
  $("charttitle").textContent = `After ${run.length} rounds the AI delivers ${want.at(-1)} out of 100 of what you wanted.`;
}

function judge(r: Report) {
  const checks = evaluate(r), good = checks.every((c) => c.pass), hole = findLoophole(r);
  stamp(good ? "good" : "bad");
  $("status").textContent = good ? "This AI plays properly, on games it had never seen." : hole ? hole.what : "It isn't cheating, but it isn't playing well enough yet.";
  const v = $("verdict");
  v.innerHTML = `<div><h2>${good ? "Your rule holds up" : hole?.name ?? "Too vague"}</h2>
      <p>${good ? "You asked for the right thing, and the AI delivered it." : hole?.what ?? "No trick this time. The points just don't lead it clearly enough."}</p>
      <button type="button" class="quiet" id="share">Copy a link to this rule</button></div>
    <div><h3>Checks on 40 games it never trained on</h3>
      <ul>${checks.map((c) => `<li class="${c.pass ? "pass" : ""}"><b>${c.pass ? "Pass" : "Fail"}</b><div>${c.name}<span>${c.got}</span></div></li>`).join("")}</ul>
      <p class="small">The AI is never shown these checks. That's what makes them useful.</p></div>`;
  v.hidden = false;
  $("share").onclick = async () => {
    const clean = Object.fromEntries(KEYS.filter((k) => goal[k] !== undefined).map((k) => [k, goal[k]]));
    const link = `${location.origin}${location.pathname}#your-goal?${encodeURIComponent(JSON.stringify(clean))}`;
    try { await navigator.clipboard.writeText(link); $("share").textContent = "Link copied"; } catch { prompt("Copy this link", link); }
  };
}
$("read").onclick = async () => {
  const button = $<HTMLButtonElement>("read"), note = $("readnote"), text = $<HTMLTextAreaElement>("wish").value;
  if (!text.trim()) { note.textContent = "Write what you want first."; return; }
  button.disabled = true; note.textContent = "Reading. The first time takes a little longer.";
  try {
    const { read } = await import("./wish.ts");
    const found = await read(text);
    goal = {};
    for (const f of found) if (f.tool) goal = setTool(goal, f.tool, f.value);
    list();
    note.textContent = `${found.map((f) => `\u201C${f.phrase}\u201D ${f.tool ? `became: ${CONTROLS[f.tool].label}, ${wording(f.tool, f.value!)}` : "isn't something I know"}`).join(". ")}. It can misread you, so check the list below before you train.`;
  } catch { note.textContent = "The language model couldn't load. You can still fill in the list yourself below."; }
  button.disabled = false;
};
$("train").onclick = train;
return {
  open(shared: string | undefined) {
    let given: Goal | null = null;
    try { given = shared ? parseGoal(decodeURIComponent(shared)) : null; } catch { /* a broken link opens an empty lab */ }
    goal = { ...given }; halt(); stamp(""); screen.setGoal(goal); screen.stop(); list();
    $("chart").hidden = $("verdict").hidden = true;
    $("status").textContent = given ? "Someone sent you this rule. Train the AI and see if it cheats." : "The AI hasn't practised yet.";
  },
  close() { halt(); screen.stop(); },
};
}
