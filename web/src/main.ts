// Shows one place at a time, chosen by the address: home, a level, the goal checker or the lab.
import { loadEngine } from "./engine.ts";
import { CHEATS, duel, star } from "./duel.ts";
import { lab } from "./lab.ts";
import { LEVELS } from "./levels.ts";
import { LINES } from "./lines.ts";
import { exhibit } from "./machine.ts";
import { PATTERNS } from "./patterns.ts";
import { keep, save } from "./save.ts";
import { hush, setSound, soundOn, speak } from "./sound.ts";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
// Two brains the real trainer learned, for the first screen.
const GOOD = [-10.08, -25.01, -11.24, 9.5, 18.09, 26, -12.38, -3.31, 47.38, -35.61, -30.08, -38.96, -28.37, -64.22, -42.41];
const FREEZE = [13.47, -13.3, -21.85, -0.12, 2.13, 52.99, -36.62, 34.22, 33.61, 44.74, -24.72, 34.61, -47.78, -34.57, -61.39];

const file = await fetch("engine.wasm");
if (!file.ok) throw new Error("engine.wasm did not load");
const bytes = await file.arrayBuffer();
const game = duel(await loadEngine(bytes), bytes), bench = lab(await loadEngine(bytes), bytes);
const small = [exhibit(await loadEngine(bytes), $<HTMLCanvasElement>("said"), { lose: -100 }, FREEZE), exhibit(await loadEngine(bytes), $<HTMLCanvasElement>("meant"), { lose: -100, piece: 1 }, GOOD)];
const PLACES = ["home", "duel", "check", "lab"] as const;

function open() {
  const [id, query] = location.hash.slice(1).split("?"), level = LEVELS.find((l) => l.id === id);
  const place = level ? "duel" : id === "check" ? "check" : id === "your-goal" ? "lab" : "home";
  game.close(); bench.close();
  for (const p of PLACES) $(p).hidden = p !== place;
  document.body.dataset.place = place;
  document.querySelectorAll<HTMLElement>("[data-place]").forEach((a) => (a.dataset.place === place ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
  hold(place !== "home" || matchMedia("(prefers-reduced-motion: reduce)").matches);
  scrollTo({ top: 0 });
  if (place === "home") home();
  if (place === "lab") bench.open(query);
  if (level) {
    const beat = /^beat=(-?\d{1,5})$/.exec(query ?? "");  // a dare from a friend's link
    game.open(level, beat ? Number(beat[1]) : null);
    if (!save.met) { save.met = true; keep(); how(); }
  }
}
function home() {
  const next = LEVELS.find((l) => !save.stars[l.id]) ?? LEVELS[0], total = LEVELS.reduce((t, l) => t + (save.stars[l.id] ?? 0), 0);
  $("playnow").setAttribute("href", `#${next.id}`); $("playnow").textContent = total ? `Play level ${LEVELS.indexOf(next) + 1}` : "Play";
  $("total").textContent = `${total} of ${LEVELS.length * 3} stars`;
  $("map").innerHTML = LEVELS.map((l, i) => { const n = save.stars[l.id] ?? 0; return `<li><a href="#${l.id}" class="${n ? "won" : l === next ? "next" : ""}"><b>${i + 1}</b><span>${l.title}</span><span class="stars" aria-label="${n} of 3 stars">${star(n)}</span></a></li>`; }).join("");
  $("caught").textContent = `${save.cheats.length} of ${Object.keys(CHEATS).length}`;
  $("dex").innerHTML = Object.entries(CHEATS).map(([name, id]) => (save.cheats.includes(id) ? `<li class="got"><b>${name}</b><span>${LINES[id][1]}</span></li>` : `<li><b>?</b><span>Not caught yet</span></li>`)).join("");
}

// How to play: three short steps, read aloud. Opens by itself the first time, and can always be skipped.
const box = $<HTMLDialogElement>("how");
let run = 0;
async function how() {
  const mine = ++run;
  if (!box.open) box.showModal();
  for (const i of [1, 2, 3] as const) {
    box.querySelectorAll("li").forEach((l, j) => l.toggleAttribute("aria-current", j === i - 1));
    await speak(`how-${i}`);
    if (mine !== run) return;
  }
  box.querySelectorAll("li").forEach((l) => l.removeAttribute("aria-current"));
}
box.querySelectorAll("li").forEach((l, i) => (l.querySelector("p")!.textContent = LINES[`how-${(i + 1) as 1 | 2 | 3}`][1]));
box.onclose = () => { run++; hush(); if (document.body.dataset.place === "duel") open(); };
$("howgo").onclick = () => box.close();
$("guideme").onclick = how;
const sound = () => { $("sound").textContent = soundOn() ? "Sound on" : "Sound off"; $("sound").setAttribute("aria-pressed", String(soundOn())); };
$("sound").onclick = () => { setSound(!soundOn()); sound(); };

let held = true;
function hold(stop: boolean) { held = stop; small.forEach((go) => go(!stop)); $("hold").textContent = stop ? "Play" : "Stop"; $("hold").setAttribute("aria-label", `${stop ? "Play" : "Stop"} the animation`); }
$("hold").onclick = () => hold(!held);

// The goal checker.
const mine = $<HTMLTextAreaElement>("mygoal");
$("ways").innerHTML = PATTERNS.map((p) => `<dt>${p.name}</dt><dd>${p.why} Ask: ${p.ask}</dd>`).join("");
$("samples").innerHTML = ["Study four hours a day", "Get more followers", "Never give a wrong answer", "Go to the gym five times a week"].map((s) => `<button type="button" class="quiet">${s}</button>`).join("");
$("samples").onclick = (e) => { const b = (e.target as HTMLElement).closest("button"); if (b) { mine.value = b.textContent!; } };
$("find").onclick = async () => {
  const button = $<HTMLButtonElement>("find"), note = $("findnote"), box = $("found"), text = mine.value.trim();
  if (!text) { note.textContent = "Write a goal first, or press one of the examples."; return; }
  button.disabled = true; box.hidden = true; note.textContent = "Checking. The first time takes a little longer.";
  try {
    const { check, safer } = await import("./check.ts");
    const found = await check(text);
    box.innerHTML = found.length ? `<ol>${found.map(({ pattern: p, like, cheat, score }, i) => {
      const at = LEVELS.findIndex((l) => l.id === p.level) + 1;
      return `<li><p class="small">${i ? "Also possible" : "Most likely"}</p><h2>${p.name}</h2><p>${p.why}</p>
        <p class="cheat">${score > 0.97 ? "The cheat" : `With a similar goal, \u201C${like}\u201D, the cheat is`}: <b>${cheat}</b></p>
        <p><b>Ask yourself:</b> ${p.ask}</p>${at ? `<a href="#${p.level}">See this cheat in level ${at}</a>` : ""}</li>`; }).join("")}</ol>
      <div class="safer"><h2>A safer version</h2><pre id="safer"></pre><button type="button" id="copy">Copy it</button></div>`
      : `<p>Nothing in the library is close to this goal. That doesn't mean it's safe. Open the list below and ask its eight questions yourself.</p>`;
    if (found.length) {
      $("safer").textContent = safer(text, found);  // the player's own words, so never as HTML
      $("copy").onclick = async () => { try { await navigator.clipboard.writeText($("safer").textContent!); $("copy").textContent = "Copied"; } catch { getSelection()!.selectAllChildren($("safer")); $("copy").textContent = "Selected, now copy it"; } };
    }
    box.hidden = false;
    note.textContent = "It compares your goal with a hand-written library of known cheats. It can miss some, so use your own judgement too.";
  } catch { note.textContent = "The model couldn't load. The list below still works without it."; }
  button.disabled = false;
};

sound();
addEventListener("hashchange", open);
open();
document.body.dataset.ready = "yes";
try { sessionStorage.removeItem("retry"); } catch { /* storage blocked: nothing to clear */ }
