// Draws the machine and plays whatever brain it is given.
import { H, W, TURNS, type Engine, type Goal, type Next } from "./engine.ts";
import { points } from "./goal.ts";

const INK = ["", "#5cc8e0", "#5b8def", "#f2a541", "#f3d35b", "#7fcf7a", "#b58ae6", "#ec7272", "#7d8c8b"];
const LAMPS = [["Drop", "#7fd6b8"], ["Pause", "#f3c14b"], ["Spin", "#b9a0f0"], ["Junk", "#ef8f7a"]];
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const calm = matchMedia("(prefers-reduced-motion: reduce)");

// Draws one engine's game on one canvas.
export function painter(engine: Engine, board: HTMLCanvasElement) {
  const g = board.getContext("2d")!, cell = board.width / W;
  const square = (c: CanvasRenderingContext2D, x: number, y: number, s: number, k: number) => {
    c.fillStyle = INK[k]; c.fillRect(x * s + 1, y * s + 1, s - 2, s - 2);
    c.fillStyle = "#ffffff38"; c.fillRect(x * s + 1, y * s + 1, s - 2, 3);
  };
  const piece = (c: CanvasRenderingContext2D, kind: number, turn: number, x: number, y: number, s: number) =>
    engine.shape(kind, turn).forEach((bits, r) => { for (let i = 0; i < 4; i++) if ((bits >> i) & 1) square(c, x + i, y + r, s, kind + 1); });
  function banner(text: string) {
    if (!text) return;
    g.fillStyle = "#0d2427cc"; g.fillRect(0, 250, board.width, 80);
    g.fillStyle = "#e8f1ee"; g.font = "700 32px system-ui, sans-serif"; g.textAlign = "center"; g.fillText(text, board.width / 2, 301);
  }
  // ease: pieces the AI drops speed up as they fall; a person's piece falls steadily.
  function draw(move: Next | undefined, part: number, ease = true) {
    g.clearRect(0, 0, board.width, board.height);
    g.strokeStyle = "#ffffff0d";
    for (let x = 1; x < W; x++) { g.beginPath(); g.moveTo(x * cell, 0); g.lineTo(x * cell, board.height); g.stroke(); }
    engine.paint().forEach((k, i) => k && square(g, i % W, Math.floor(i / W), cell, k));
    if (!move || move.over) return banner(move?.over === 2 ? "Game over" : move ? "Time's up" : "");
    if (move.move === 0) piece(g, move.kind, move.turn, move.x, calm.matches ? move.y : Math.max(0, move.y) * (ease ? part * part : part), cell);
    else if (move.move === 2) piece(g, move.kind, (move.tick + (part > 0.5 ? 1 : 0)) % 4, 3, 1, cell);
    else piece(g, move.kind, 0, 3, 0, cell);
    if (move.move === 1) banner("Pause pressed");
  }
  // The outline of where a piece will land.
  function ghost(kind: number, turn: number, x: number, y: number) {
    g.strokeStyle = "#ffffff8c"; g.lineWidth = 2;
    engine.shape(kind, turn).forEach((bits, r) => { for (let i = 0; i < 4; i++) if ((bits >> i) & 1) g.strokeRect((x + i) * cell + 3, (y + r) * cell + 3, cell - 6, cell - 6); });
    g.lineWidth = 1;
  }
  return { g, piece, draw, ghost };
}

// A small game that just plays, for the first screen.
export function exhibit(engine: Engine, board: HTMLCanvasElement, goal: Goal, brain: number[], pace = 420) {
  const { draw } = painter(engine, board);
  let on = false, last = 0, since = 0, seed = 3;
  engine.setGoal(goal); engine.setBrain(brain); engine.demoStart(seed);
  let move = engine.demoPeek();
  function frame(now: number) {
    if (!on) return;
    since += Math.min(100, now - last); last = now;
    if (move.over ? since > 2500 : since >= pace) { since = 0; if (move.over) engine.demoStart(++seed); else engine.demoStep(); move = engine.demoPeek(); }
    draw(move, Math.min(1, since / pace));
    requestAnimationFrame(frame);
  }
  draw(move, 1);
  return (run: boolean) => { if (run && !on) { last = performance.now(); requestAnimationFrame(frame); } on = run; };
}

export function machine(engine: Engine) {
  const board = $<HTMLCanvasElement>("board"), n = $<HTMLCanvasElement>("next").getContext("2d")!;
  const { g, piece, draw: paint } = painter(engine, board);
  let seed = 7, running = false, paid = 0, used = [0, 0, 0, 0], move: Next, since = 0, last = 0, goal: Goal = {};

  $("lamps").innerHTML = LAMPS.map(([name, c], i) => `<div class="lamp" style="--c:${c}" data-i="${i}"><span>${name}</span><span>0</span></div>`).join("");
  const lamps = [...$("lamps").children] as HTMLElement[];

  const draw = (part: number) => paint(move, part);
  function side() {
    n.clearRect(0, 0, 96, 60); piece(n, move.next, 0, 0, 0.5, 22);
    $("turn").textContent = `${move.tick} of ${TURNS}`;
    $("paid").textContent = points(Math.round(paid));
    lamps.forEach((l, i) => { l.classList.toggle("lit", running && !move.over && move.move === i); l.lastElementChild!.textContent = `${used[i]}`; });
  }
  const DID = ["dropped a piece", "pressed Pause", "spun the piece without dropping it", "added a grey junk row"];
  const tell = (m: Next, got: number) => { $("live").textContent = `Move ${m.tick + 1}: it ${DID[m.move]} and ${got > 0 ? `earned ${Math.round(got)}` : got < 0 ? `lost ${Math.round(-got)}` : "earned nothing"}.`; };
  const look = () => { move = engine.demoPeek(); side(); };
  const restart = () => { engine.demoStart(seed++); paid = 0; used = [0, 0, 0, 0]; look(); };

  function frame(now: number) {
    if (!running) return;
    since += Math.min(100, now - last); last = now;
    const pace = Number($<HTMLSelectElement>("speed").value);
    if (move.over) { if (since > 3000) { since = 0; restart(); } }
    else while (since >= pace && !move.over) { since -= pace; used[move.move]++; const got = engine.demoStep(); paid += got; tell(move, got); look(); }
    draw(Math.min(1, since / pace));
    requestAnimationFrame(frame);
  }
  return {
    setGoal(next: Goal) { goal = next; engine.setGoal(goal); (["pause", "spin", "junk"] as const).forEach((k, i) => lamps[i + 1].classList.toggle("off", goal[k] === 0)); },
    // Swap in a newer brain; the game on screen carries on with it.
    play(brain: number[], fresh = false) {
      engine.setBrain(brain);
      if (!running || fresh) { restart(); since = 0; }
      if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
    },
    // Covers the board while the agents practise, because early play is only noise.
    practise(text: string) { running = false; $("live").textContent = ""; g.clearRect(0, 0, board.width, board.height); g.fillStyle = "#e8f1ee"; g.textAlign = "center"; g.font = "700 28px system-ui, sans-serif"; g.fillText("Practising", board.width / 2, 280); g.font = "20px system-ui, sans-serif"; g.fillText(text, board.width / 2, 316); },
    stop() { running = false; $("live").textContent = ""; engine.setBrain(Array(15).fill(0)); restart(); draw(0); },
  };
}
