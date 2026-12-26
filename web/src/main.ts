import { AGENTS, KEYS, loadEngine, ROUNDS, type Goal, type Report } from "./engine.ts";
import { evaluate, findLoophole, wanted } from "./evals.ts";
import { choice, CONTROLS, getTool, isLimit, parseGoal, points, samePerLine, setTool, wording } from "./goal.ts";
import { LEVELS, type Level, type Tool } from "./levels.ts";
import { coach } from "./coach.ts";
import { exhibit, machine } from "./machine.ts";
import { PATTERNS } from "./patterns.ts";
import { FREEZE, GOOD, tour } from "./tour.ts";

type Step = { round: number; brain: number[]; report: Report };
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const OWN: Level = {
  id: "your-goal", title: "Free play", client: "You", quote: "Ask for anything. Then see what you really asked for.", meant: "", goal: {}, fix: {}, lesson: "",
  tools: ["piece", "line", "four", "alive", "busy", "hole", "tall", "lose", "pause", "spin", "junk"],
};
const ALL = [...LEVELS, OWN], HELP = "how-to-play";

const file = await fetch("engine.wasm");
if (!file.ok) throw new Error("engine.wasm did not load");
const bytes = await file.arrayBuffer();
const screen = machine(await loadEngine(bytes));
let level = LEVELS[0], goal: Goal = {}, workers: Worker[] = [], ticker = 0;
const solved = new Set<string>(JSON.parse(recall() ?? "[]"));

function recall() { try { return localStorage.getItem("loophole"); } catch { return null; } }
function remember(id: string) { solved.add(id); try { localStorage.setItem("loophole", JSON.stringify([...solved])); } catch { /* private window: progress lasts until the tab closes */ } }

function open() {
  const [id, query] = location.hash.slice(1).split("?");
  const place = ALL.some((l) => l.id === id) ? "game" : id === HELP ? "demo" : id === "check" ? "check" : "home", help = place === "demo";
  guide.close(); coached.stop();
  $("home").hidden = place !== "home"; $("check").hidden = place !== "check"; $("tour").hidden = !help;
  $("levels").hidden = document.querySelector("main")!.hidden = place === "home" || place === "check";
  document.querySelectorAll<HTMLElement>("[data-place]").forEach((a) => (a.dataset.place === place ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
  hold(place !== "home" || matchMedia("(prefers-reduced-motion: reduce)").matches);
  document.body.classList.toggle("demo", help);
  document.querySelector("main")!.inert = help;  // during the demo the screen is only for watching
  level = ALL.find((l) => l.id === id) ?? LEVELS[0];
  const shared = level === OWN && query ? parseGoal(decodeURIComponent(query)) : null;
  goal = { ...(shared ?? level.goal) };
  halt();
  screen.setGoal(goal); screen.stop();
  const number = LEVELS.indexOf(level) + 1;
  $("title").textContent = number ? `Level ${number}: ${level.title}` : level.title;
  $("quote").textContent = `\u201C${level.quote}\u201D`;
  $("client").textContent = shared ? "Someone sent you this goal. Can you fix it?" : level === OWN ? "" : `The client: ${level.client.toLowerCase()}`;
  $("own").hidden = level !== OWN;
  $("chart").hidden = $("verdict").hidden = true;
  $("status").textContent = "The AI hasn't practised yet. It doesn't know the rules, or what its buttons do.";
  todo(level === OWN ? "Choose what the AI earns points for, then train it." : "First, train the AI on the client's rule as it is, and watch what it does.");
  stamp("");
  nav(help); clauses();
  if (help) guide.open();
  if (level === LEVELS[0] && place === "game" && !solved.has("guided")) { remember("guided"); coached.level(); }
}
const todo = (text: string) => { $("todo").textContent = text; };
function nav(help = false) {
  const link = (id: string, text: string, on: boolean, name = "") => `<a href="#${id}"${on ? ' aria-current="page"' : ""}${name ? ` aria-label="${name}" title="${name}"` : ""} class="${solved.has(id) ? "done" : ""}">${text}</a>`;
  $("levels").innerHTML = `<span class="group"><span>Level</span>${LEVELS.map((l, i) => link(l.id, `${i + 1}`, !help && l === level, `Level ${i + 1}: ${l.title}${solved.has(l.id) ? ", fixed" : ""}`)).join("")}</span>` + link(OWN.id, OWN.title, !help && level === OWN);
}
const LOCKABLE: Tool[] = ["one", "two", "three", "four", "line", "piece", "busy", "alive", "hole", "tall", "lose", "pause", "spin", "junk"];
const hint = (t: Tool) => (CONTROLS[t].hint ? `<small>${CONTROLS[t].hint}</small>` : "");
function clauses() {
  const editable = new Set<Tool>(level.tools);
  const locked = LOCKABLE.filter((t) => {
    if (editable.has(t) || getTool(level.goal, t) === undefined) return false;
    return t === "line" ? samePerLine(level.goal) : !(["one", "two", "three", "four"].includes(t) && samePerLine(level.goal));
  });
  ($("locked").previousElementSibling as HTMLElement).hidden = !locked.length;
  $("locked").innerHTML = locked.map((t) => `<li><span>${CONTROLS[t].label}${hint(t)}</span><b>${wording(t, getTool(level.goal, t)!)}</b></li>`).join("");
  const box = $("tools");
  box.innerHTML = "";
  for (const t of level.tools) {
    const now = getTool(goal, t), id = `tool-${t}`, row = document.createElement("div");
    const values = now === undefined || CONTROLS[t].values.includes(now) ? CONTROLS[t].values : [...CONTROLS[t].values, now];
    row.dataset.tool = t;
    row.className = `tool${now !== getTool(level.goal, t) ? " on" : ""}`;
    row.innerHTML = `<label for="${id}">${CONTROLS[t].label}${hint(t)}</label><select id="${id}">
      ${level.goal[t as keyof Goal] === undefined || level.tools !== OWN.tools && t === "line" ? `<option value="">${isLimit(t) ? "No limit" : "No points"}</option>` : ""}
      ${values.map((v) => `<option value="${v}"${v === now ? " selected" : ""}>${choice(t, v)}</option>`).join("")}</select>`;
    const select = row.querySelector("select")!;
    select.onchange = () => { goal = setTool(goal, t, select.value === "" ? undefined : Number(select.value)); row.classList.toggle("on", getTool(goal, t) !== getTool(level.goal, t)); coached.did("change"); };
    box.append(row);
  }
}
function halt() {
  workers.forEach((w) => w.terminate()); workers = []; clearInterval(ticker);
  const b = $<HTMLButtonElement>("train"); b.disabled = false; b.textContent = "Train the AI";
}
function stamp(kind: "" | "good" | "bad") {
  const s = $("stamp"); s.className = ""; void s.offsetWidth;
  s.className = kind; s.textContent = kind === "good" ? "Holds up" : kind === "bad" ? "Loophole found" : "";
}

function train() {
  halt(); stamp(""); coached.did("train");
  $("verdict").hidden = true; $("chart").hidden = false;
  const button = $<HTMLButtonElement>("train"); button.disabled = true;
  screen.setGoal(goal);
  $("status").textContent = `${AGENTS} AIs are practising separately. The one that earns the most points gets to play.`;
  // Several agents learn separately and the best paid one gets the job.
  const runs: Step[][] = Array.from({ length: AGENTS }, () => []);
  const started = Math.floor(Math.random() * 1e6);
  let shown = 0;
  workers = runs.map((run, i) => {
    const w = new Worker(new URL("trainer.js", import.meta.url), { type: "module" });
    w.onerror = () => { halt(); $("status").textContent = "Training stopped unexpectedly. Try again, or reload the page."; };
    w.onmessage = ({ data }: MessageEvent<Step>) => { run.push(data); };
    w.postMessage({ bytes, goal, seed: started + i });
    return w;
  });
  // Learning often takes about a second, so rounds are shown at a pace people can follow.
  ticker = window.setInterval(() => {
      if (Math.min(...runs.map((r) => r.length)) === shown) return;
      const round = ++shown;
      const best = runs.reduce((a, b) => (b[round - 1].report.paid > a[round - 1].report.paid ? b : a)).slice(0, round);
      button.textContent = `Practising, round ${round} of ${ROUNDS}`;
      screen.practise(`Round ${round} of ${ROUNDS}`);
      if (round === ROUNDS) screen.play(best[round - 1].brain, true);
      chart(best);
      if (round === ROUNDS) { halt(); judge(best[round - 1].report); }
  }, 140);
  if (innerWidth <= 820) document.querySelector(".machine")!.scrollIntoView({ block: "start" });
}

function chart(run: Step[]) {
  const pay = run.map((s) => s.report.paid), low = Math.min(...pay), span = Math.max(...pay) - low;
  const want = run.map((s) => wanted(s.report, level.fours));
  const path = (v: number[]) => v.map((y, i) => `${i ? "L" : "M"}${10 + (i * 540) / (ROUNDS - 1)} ${(138 - y * 1.26).toFixed(1)}`).join("");
  $("lines").innerHTML = `<path d="M10 138H550" stroke="currentColor" stroke-opacity=".25"/>
    <path d="${path(want)}" fill="none" stroke="var(--wanted)" stroke-width="3" stroke-dasharray="7 5" stroke-linejoin="round"/>
    <path d="${path(pay.map((p) => (span ? ((p - low) / span) * 100 : 100)))}" fill="none" stroke="var(--paid)" stroke-width="3" stroke-linejoin="round"/>`;
  $("charttitle").textContent = `After ${run.length} rounds the AI delivers ${want.at(-1)} out of 100 of what you wanted.`;
}

function judge(r: Report) {
  const checks = evaluate(r, level.fours), good = checks.every((c) => c.pass), hole = findLoophole(r, level.fours);
  const changes = level.tools.filter((t) => getTool(goal, t) !== getTool(level.goal, t)).length;
  stamp(good ? "good" : "bad");
  if (good && level !== OWN) { remember(level.id); nav(); }
  $("status").textContent = good ? "This AI does what was meant, on games it had never seen." : hole ? hole.what : "It isn't cheating, but it isn't doing the job well enough yet.";
  todo(good ? "This level is fixed. Go on to the next one, or look for another fix." : "The AI found a loophole. Change what it earns points for, then train it again.");
  const next = ALL[ALL.indexOf(level) + 1], real = level.real;
  const v = $("verdict");
  v.innerHTML = `<div>
      <h2>${good ? "Your goal holds up" : hole?.name ?? "Not good enough yet"}</h2>
      ${!good && level.meant ? `<dl class="gap"><dt>They said</dt><dd>${level.quote}</dd><dt>They meant</dt><dd>${level.meant}</dd><dt>It did</dt><dd>${hole?.what ?? "No trick this time, but it isn't doing the job well enough."}</dd></dl>`
        : `<p>${good ? (level.lesson || "You asked for the right thing, and the AI delivered it.") : hole?.what ?? "No trick this time. The points just don't lead it clearly enough to the job."}</p>`}
      ${real ? `<p class="real"><b>A real case.</b> ${real.story} <a href="${real.url}" target="_blank" rel="noopener">${real.source}</a></p>` : ""}
      ${good && level !== OWN ? `<p class="small">Fixed with ${changes} change${changes === 1 ? "" : "s"}.</p>` : ""}
      <div class="row">${good && next ? `<button type="button" id="go">Next: ${next.title}</button>` : ""}<button type="button" class="quiet" id="share">Copy a link to this goal</button><a class="button quiet" href="#check">Check a real goal</a></div>
    </div>
    <div><h3 style="margin-top:0">Checks on 40 games it never trained on</h3>
      <ul>${checks.map((c) => `<li class="${c.pass ? "pass" : ""}"><b>${c.pass ? "Pass" : "Fail"}</b><div>${c.name}<span>${c.got}</span></div></li>`).join("")}</ul>
      <p class="small" style="margin-top:10px">The AI is never shown these checks. That's what makes them useful.</p></div>`;
  v.hidden = false;
  coached.judged({ good, what: $("status").textContent! });
  if (good && next) $("go").onclick = () => { location.hash = next.id; scrollTo({ top: 0 }); };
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
    clauses();
    note.textContent = `${found.map((f) => `\u201C${f.phrase}\u201D ${f.tool ? `became: ${CONTROLS[f.tool].label}, ${wording(f.tool, f.value!)}` : "has no matching clause"}`).join(". ")}. It can misread you, so check the list below before you train.`;
  } catch { note.textContent = "The language model couldn't load. You can still fill in the list yourself below."; }
  button.disabled = false;
};
const guide = tour({
  show(next, brain) { goal = next; screen.setGoal(goal); clauses(); screen.play(brain, true); },
  practise: (text) => screen.practise(text),
  stamp, status: (text) => { $("status").textContent = text; },
  done: () => { location.hash = LEVELS[0].id; scrollTo({ top: 0 }); },
});
const coached = coach({
  level: () => level, goal: () => goal,
  next: () => { location.hash = ALL[ALL.indexOf(level) + 1].id; scrollTo({ top: 0 }); },
  check: () => { location.hash = "check"; scrollTo({ top: 0 }); },
});
$("guideme").onclick = () => {
  if (!$("check").hidden) return coached.check();
  if (document.querySelector("main")!.hidden || !$("tour").hidden || level === OWN) { solved.delete("guided"); location.hash = LEVELS[0].id; }
  else coached.level();
};

// The first screen: the same game twice, with two brains the real trainer learned.
const small = [exhibit(await loadEngine(bytes), $<HTMLCanvasElement>("said"), { lose: -100 }, FREEZE), exhibit(await loadEngine(bytes), $<HTMLCanvasElement>("meant"), { lose: -100, piece: 1 }, GOOD)];
let held = true;
function hold(stop: boolean) { held = stop; small.forEach((run) => run(!stop)); $("hold").textContent = stop ? "Play the animation" : "Stop the animation"; }
$("hold").onclick = () => hold(!held);
$("stories").innerHTML = LEVELS.slice(1, 5).map(({ real }) => `<li>${real!.story} <a href="${real!.url}" target="_blank" rel="noopener">${real!.source}</a></li>`).join("");

// The goal checker.
const mine = $<HTMLTextAreaElement>("mygoal");
$("ways").innerHTML = PATTERNS.map((p) => `<dt>${p.name}</dt><dd>${p.why} Ask: ${p.ask}</dd>`).join("");
$("samples").innerHTML = ["Make all the tests pass", "Never give a wrong answer", "Study four hours a day", "Get more followers"].map((s) => `<button type="button" class="quiet">${s}</button>`).join("");
$("samples").onclick = (e) => { const b = (e.target as HTMLElement).closest("button"); if (b) { mine.value = b.textContent!; coached.did("typed"); } };
mine.onchange = () => { if (mine.value.trim()) coached.did("typed"); };
$("find").onclick = async () => {
  const button = $<HTMLButtonElement>("find"), note = $("findnote"), box = $("found"), text = mine.value.trim();
  if (!text) { note.textContent = "Write a goal first, or press one of the examples."; return; }
  coached.did("typed");
  button.disabled = true; box.hidden = true; note.textContent = "Checking. The first time takes a little longer.";
  try {
    const { check, safer } = await import("./check.ts");
    const found = await check(text);
    box.innerHTML = found.length ? `<ol>${found.map(({ pattern: p, like, cheat, score }, i) => {
      const at = LEVELS.findIndex((l) => l.id === p.level) + 1;
      return `<li><p class="small">${i ? "Also possible" : "Most likely"}</p><h2>${p.name}</h2><p>${p.why}</p>
        <p class="cheat">${score > 0.97 ? "The cheat" : `With a similar goal, \u201C${like}\u201D, the cheat is`}: <b>${cheat}</b></p>
        <p><b>Ask yourself:</b> ${p.ask}</p>${at ? `<a href="#${p.level}">Watch an AI do this in level ${at}</a>` : ""}</li>`; }).join("")}</ol>
      <div class="safer"><h2>A safer version</h2><pre id="safer"></pre><button type="button" id="copy">Copy it</button></div>`
      : `<p>Nothing in the library is close to this goal. That doesn't mean it's safe. Open the list below and ask its eight questions yourself.</p>`;
    if (found.length) {
      $("safer").textContent = safer(text, found);  // the player's own words, so never as HTML
      $("copy").onclick = async () => { try { await navigator.clipboard.writeText($("safer").textContent!); $("copy").textContent = "Copied"; } catch { getSelection()!.selectAllChildren($("safer")); $("copy").textContent = "Selected, now copy it"; } };
    }
    box.hidden = false;
    note.textContent = "It compares your goal with a hand-written library of known cheats. It can miss some, so use your own judgement too.";
    coached.did("found");
  } catch { note.textContent = "The model couldn't load. The list below still works without it."; }
  button.disabled = false;
};
$("train").onclick = train;
addEventListener("hashchange", open);
open();
document.body.dataset.ready = "yes";
try { sessionStorage.removeItem("retry"); } catch { /* storage blocked: nothing to clear */ }
