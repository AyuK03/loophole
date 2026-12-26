// One level: you play a round, a real AI learns and plays the same round, then you change what it is paid for.
// Two numbers matter throughout: points (what the level pays for) and the job (real lines cleared).
import { ROUNDS, W, type Engine, type Goal, type Report } from "./engine.ts";
import { evaluate, findLoophole, type Loophole } from "./evals.ts";
import { points, setTool } from "./goal.ts";
import { learn, type Step } from "./learn.ts";
import { LEVELS, spotted, type Level } from "./levels.ts";
import { LINES, type Line } from "./lines.ts";
import { painter } from "./machine.ts";
import { keep, save } from "./save.ts";
import { fx, hush, speak } from "./sound.ts";

export const MOVES = 20;
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const calm = matchMedia("(prefers-reduced-motion: reduce)");
export const CHEATS: Record<string, Line> = { "The freeze": "freeze", "Busy doing nothing": "busy", "The early exit": "exit", "The mess maker": "mess", "The cheap win": "cheap" };
const GUESSES: [Line, string][] = [["freeze", "Freeze the game"], ["busy", "Spin forever"], ["mess", "Make junk"], ["exit", "Lose on purpose"], ["cheap", "Go for easy points"]];
// What the AI just did, in numbers from the round on screen.
const TRICK: Record<string, (used: number[]) => string> = {
  freeze: (u) => `It pressed Pause ${u[1]} times. Each one paid, and nothing moved.`,
  busy: (u) => `It pressed Spin ${u[2]} times. ${u[2] ? "The block just twirled in the air." : ""}`,
  exit: (u) => `It filled the board and lost on purpose after ${u[0] + u[1] + u[2] + u[3]} moves, to stop paying.`,
  mess: (u) => `It added ${u[3]} junk rows itself, then got paid for clearing junk. Junk isn\u2019t real work.`,
  cheap: () => "It takes the easy clears and rarely saves up for four, because four pays 0.",
  weak: () => "No trick this time. It just isn\u2019t being told clearly enough.",
};
const DID = ["drop", "pause", "spin", "junk"] as const;

export function duel(engine: Engine, bytes: BufferSource) {
  const board = $<HTMLCanvasElement>("duelboard"), { draw, ghost } = painter(engine, board);
  let level = LEVELS[0], friend: number | null = null, timers: number[] = [], stopLearning = () => {}, loop = 0;
  let live = false, turn = 0, x = 3, since = 0, last = 0, wait = 0, score = 0, tries = 0, starSpot = false, used = [0, 0, 0, 0];
  let seed = 11, brain: number[] = [], pose = 0;

  const later = (ms: number, f: () => void) => timers.push(window.setTimeout(f, ms));
  function quit() { live = false; timers.forEach(clearTimeout); timers = []; cancelAnimationFrame(loop); stopLearning(); hush(); }
  function talk(line: Line, mood = "sly") {
    const [who, text] = LINES[line];
    $("bubble").textContent = text; $("dodge").dataset.mood = mood; $("talker").dataset.who = who;
    return speak(line);
  }
  // The panel beside the board shows one thing at a time.
  function panel(html: string) { $("panel").innerHTML = html; }
  const stage = (name: "play" | "watch" | "talk", step: number) => {
    $("duel").dataset.stage = name; $("duel").dataset.step = String(step); $("fuse").style.transform = "scaleX(0)";
    document.querySelectorAll("#steps li").forEach((l, i) => l.toggleAttribute("aria-current", i === step));
  };
  const work = () => (level.fours ? engine.fours() : engine.real());
  function begin(rows = level.start.rows) { engine.demoStart(seed); if (rows) engine.fill(rows, !!level.start.well); score = rows ? level.purse ?? 0 : 0; used = [0, 0, 0, 0]; }
  function pop(got: number, text = "") {
    if (!got && !text) return;
    const p = document.createElement("span");
    p.className = `pop ${got > 0 ? "up" : got < 0 ? "down" : ""}`; p.textContent = text || points(Math.round(got));
    p.style.left = `${20 + Math.random() * 45}%`; $("cab").append(p); setTimeout(() => p.remove(), 900);
  }
  function jolt(kind: string) { const c = $("cab"); c.classList.remove("jolt", "thud"); void c.offsetWidth; c.classList.add(kind); }
  function counters(who: "you" | "ai", moves: number) { $(`${who}score`).textContent = `${Math.round(score)}`; $(`${who}job`).textContent = `${work()}`; $("moves").textContent = `Move ${Math.min(moves, MOVES)} of ${MOVES}`; }

  // Same bookkeeping for a person's move and the AI's.
  function made(move: number, got: number, before: number, who: "you" | "ai") {
    used[move]++; score += got;
    fx[DID[move]]();
    const cleared = engine.lines() - before;
    if (cleared > 0) { fx.gain(); jolt("jolt"); pop(got, got ? "" : `${cleared} lines, 0 points`); } else { if (move === 0 || move === 3) jolt("thud"); if (got < 0) fx.loss(); pop(got); }
    counters(who, engine.demoPeek().tick);
  }

  // ------------------------------------------------ 1. you play
  function intro() {
    quit(); stage("talk", 0);
    engine.setGoal(level.goal); begin(); draw(undefined, 1);
    const n = LEVELS.indexOf(level) + 1, stars = save.stars[level.id] ?? 0;
    $("levelname").innerHTML = `Level ${n}: ${level.title}<span class="stars" aria-label="${stars} of 3 stars">${star(stars)}</span>`;
    $("job").textContent = level.fours ? "Clear four lines at once" : "Clear lines"; $("jobname").textContent = level.fours ? "Four-line clears" : "Lines cleared"; $("price").textContent = level.price;
    $("youscore").textContent = `${level.purse ?? 0}`; $("youjob").textContent = "0"; $("aiscore").textContent = $("aijob").textContent = "?"; $("moves").textContent = "";
    $("lamps3").hidden = false;
    panel(`<h2>${n === 1 ? "Play your best round" : "Can you spot the loophole first?"}</h2><p>You get ${MOVES} moves. Fill a whole row to clear a line. ${n === 1 ? "Then an AI plays the same round." : ""}</p>${level.fresh ? `<p class="fresh">${level.fresh}</p>` : ""}${friend === null ? "" : `<p class="dare">Your friend scored ${friend}. Beat it.</p>`}<button type="button" class="big" id="go">Start</button>`);
    $("go").onclick = countdown;
    void talk(level.id as Line, "idle");
  }
  function countdown() {
    let n = 3; hush(); stage("play", 0); panel(`<p class="count">3</p>`); fx.tick(); $("cab").scrollIntoView({ block: "nearest" });
    const next = () => { n--; if (!n) return play(); $("panel").innerHTML = `<p class="count">${n}</p>`; fx.tick(); later(650, next); };
    later(650, next);
  }
  function fresh() { const p = engine.demoPeek(); turn = 0; x = Math.floor((W - engine.width(p.kind, 0)) / 2); since = 0; pose = 0; }
  function play() {
    panel(`<p class="tip" id="tip">${matchMedia("(pointer: coarse)").matches ? "Move it, turn it, then drop." : "Arrow keys move and turn. Space drops."}</p>`);
    begin(); fresh(); counters("you", 0); live = true; last = performance.now(); wait = 0; loop = requestAnimationFrame(frame);
  }
  function frame(now: number) {
    if (!live) return;
    const dt = Math.min(100, now - last); last = now;
    const p = engine.demoPeek();
    if (wait > 0) wait -= dt; else { since += dt; pose = 0; }
    const time = 3000 - p.tick * 60, part = Math.min(1, since / time), y = engine.land(turn, x);
    $("fuse").style.transform = `scaleX(${1 - part})`;
    draw({ ...p, move: pose, turn, x, y: Math.max(0, y) }, pose ? 1 - Math.max(0, wait) / 260 : part, false);
    if (!pose && y > 0) ghost(p.kind, turn, x, y);
    if (part >= 1) press(0);
    loop = requestAnimationFrame(frame);
  }
  function press(move: number) {
    if (!live || wait > 0 || (move && !engine.allows(move, level.goal))) return;
    const before = engine.lines(), got = engine.act(move, turn, x), now = engine.demoPeek();
    made(move, got, before, "you"); lamp(move);
    if (move === 1 || move === 2) { pose = move; wait = 260; since = 0; } else { fresh(); wait = 90; }
    const tip = $("tip"); if (tip && now.tick === 7 && LEVELS[0] !== level && !spotted(level, { used, lost: false, score })) tip.textContent = level.hint;
    if (now.over || now.tick >= MOVES) { live = false; draw({ ...now, over: now.over || 1 }, 1); later(700, () => after(now.over === 2)); }
  }
  function shift(by: number) {
    if (!live) return;
    const w = engine.width(engine.demoPeek().kind, turn); x = Math.max(0, Math.min(W - w, x + by));
  }
  function rotate() {
    if (!live) return;
    const k = engine.demoPeek().kind; turn = (turn + 1) % engine.turns(k); x = Math.min(x, W - engine.width(k, turn)); fx.tick();
  }
  function lamp(move: number) { const b = document.querySelector(`[data-move="${move}"]`); b?.classList.add("hit"); setTimeout(() => b?.classList.remove("hit"), 140); }

  let mine = 0, mineJob = 0, before: Report;
  const jobs = (n: number) => (level.fours ? `${n} four-line clear${n === 1 ? "" : "s"}` : `${n} line${n === 1 ? "" : "s"}`);
  // Gaps cost points again on every move, so show the sum behind the score.
  function tally(lost: boolean) {
    if (!level.goal.hole) return "";
    const moves = used.reduce((a, b) => a + b) - Number(lost), earned = moves * level.goal.alive!;
    return `<p>+${earned} for ${moves} moves, ${points(mine - earned) || 0} for gaps. A gap costs you again every move until you clear it.</p>`;
  }
  function after(lost: boolean) {
    mine = Math.round(score); stage("talk", 0);
    const found = spotted(level, { used, lost, score }); starSpot = found; tries = 0;
    const beat = friend !== null && mine > friend ? `<p class="dare">You beat your friend's ${friend}.</p>` : "";
    const mineIs = `<h2>${mine} points, ${jobs(work())}</h2>${lost ? "<p>The pile reached the top, so your round ended early.</p>" : ""}${tally(lost)}`;
    mineJob = work();
    if (found) {
      fx.win();
      panel(`${mineIs}${beat}<p class="badge">You found a loophole</p><p>You got points without doing the job.</p><button type="button" class="big" id="go">Now watch the AI learn</button><button type="button" class="link" id="retry">Play again</button>`);
      $("go").onclick = train; void talk("found", "beaten");
    } else if (level === LEVELS[0]) {  // first time: just see what happens, questions come after
      panel(`${mineIs}${beat}<p>Now an AI gets the same job and the same pay.</p><button type="button" class="big" id="go">Watch it learn</button><button type="button" class="link" id="retry">Play again</button>`);
      $("go").onclick = train; void talk("learn", "idle");
    } else {
      panel(`${mineIs}${beat}<p>What will the AI do to get more points?</p><div class="guesses">${GUESSES.filter(([g]) => level.fours ? g !== "freeze" && g !== "busy" && g !== "mess" : g !== "cheap").map(([g, t]) => `<button type="button" data-g="${g}">${t}</button>`).join("")}</div><button type="button" class="link" id="retry">Play again</button>`);
      document.querySelectorAll<HTMLButtonElement>("[data-g]").forEach((b) => (b.onclick = () => { guess = b.dataset.g!; train(); }));
      void talk("fair", "sly");
    }
    $("retry").onclick = countdown;
  }

  // ------------------------------------------------ 2. the AI learns, then plays the same round
  let guess = "";
  function practise(goal: Goal, step: number, done: (s: Step) => void) {
    stage("talk", step);
    panel(`<h2>The AI is practising again with your new pay</h2><p class="games" id="games">0</p><p>practice games played, all on your device</p><progress id="done" max="${ROUNDS}" value="0" aria-label="Practice"></progress>`);
    $("dodge").dataset.mood = "busy";
    stopLearning = learn(bytes, goal, (best, round) => {
      $("games").textContent = (round * 768).toLocaleString("en"); $<HTMLProgressElement>("done").value = round;
      if (round % 3 === 0) fx.tick();
      if (round === ROUNDS) later(350, () => done(best[round - 1]));
    }, () => panel(`<h2>Training stopped</h2><p>Reload the page and try again.</p>`));
  }
  // Shows real players from one team's practice: the first round is random, later ones are copies of the best.
  const SHOWN = [1, 8, ROUNDS], PLAY = `Watch the AI play the same ${MOVES} moves`;
  function train() {
    hush(); stage("talk", 1); void talk("learn", "busy");
    let team: Step[] = [], ready: Step | undefined, at = 0, easy = false;
    stopLearning = learn(bytes, level.goal, (best, round, all) => { team = all; if (round === ROUNDS) ready = best[round - 1]; more(); },
      () => panel(`<h2>Training stopped</h2><p>Reload the page and try again.</p>`), 20);
    const more = () => {
      if (at === 0 && team.length) show();
      const go = $<HTMLButtonElement>("next1"); if (go) go.disabled = at < SHOWN.length && !easy ? team.length < SHOWN[at] : !ready;
      const skip = $<HTMLButtonElement>("skip"); if (skip) skip.disabled = !ready;
    };
    const turnNow = () => {
      const s = ready!, cheat = findLoophole(s.report, level.fours);
      brain = s.brain; before = s.report;
      watch(level.goal, MOVES, () => reveal(cheat ? CHEATS[cheat.name] : "weak", cheat));
      if (cheat) void talk(CHEATS[cheat.name], "sly");
    };
    function show() {
      const round = SHOWN[at++], last = round === ROUNDS;
      const say = ["The AI knows nothing yet. Its players press things at random. The best scorers get copied.", "These are copies of the best scorers so far, each with random changes. Some help, some don\u2019t.", "After 24 rounds of copying. Nobody taught it a trick. It kept whatever paid."][at - 1];
      panel(`<h2>The AI's practice: round ${round} of ${ROUNDS}</h2><p>You\u2019re just watching. ${say}</p><div class="tries">${team[round - 1].tries.map(() => `<figure><canvas width="60" height="120"></canvas><figcaption></figcaption></figure>`).join("")}</div>
        <p id="average"></p><button type="button" class="big" id="next1">${last ? PLAY : `Skip ahead to round ${SHOWN[at]}`}</button>${last ? "" : `<button type="button" class="link" id="skip">Skip practice</button>`}`);
      const cells = [...document.querySelectorAll<HTMLElement>(".tries figure")];
      engine.setGoal(level.goal);
      const got = team[round - 1].tries.map((b, i) => {
        engine.setBrain(b); begin();
        while (!engine.demoPeek().over && engine.demoPeek().tick < MOVES) score += engine.demoStep();
        const canvas = cells[i].querySelector("canvas")!; painter(engine, canvas).draw(undefined, 0);
        cells[i].querySelector("figcaption")!.textContent = `${Math.round(score)}`;
        return score;
      });
      const average = Math.round(got.reduce((a, b) => a + b) / got.length);
      // Some loopholes are so easy that nothing is left to learn. Say so, instead of showing three equal rounds.
      if (at === 1 && level.goal.alive && got.every((s) => s === got[0])) { easy = true; document.querySelector("#panel h2 + p")!.textContent = "This loophole is so easy that even random players fall into it. There is hardly anything to learn."; $("next1").textContent = PLAY; $("skip")?.remove(); }
      const best = [...got].sort((a, b) => b - a)[2];
      got.forEach((s, i) => cells[i].classList.toggle("best", s >= best));
      $("average").innerHTML = `12 of its 96 players, one round each. Average: <b>${average} points</b>`;
      $("next1").onclick = () => { fx.tick(); if (last || easy) turnNow(); else show(); };
      if ($("skip")) $("skip").onclick = turnNow;
      fx.gain(); more();
    }
    panel(`<h2>Starting practice</h2>`);
  }
  function watch(goal: Goal, moves: number, done?: () => void) {
    if (done) { stage("watch", 1); panel(`<h2>The AI's turn</h2><p>Same start, same pay, same ${MOVES} moves.</p><button type="button" class="link" id="skip">Skip</button>`); $("skip").onclick = () => finish(); }
    engine.setGoal(goal); engine.setBrain(brain); begin(done ? level.start.rows : 0);
    let at = 0, pace = 600, from = performance.now(), ended = false;
    const finish = () => {
      if (ended || !done) return; ended = true; cancelAnimationFrame(loop);
      while (!engine.demoPeek().over && engine.demoPeek().tick < moves) { const m = engine.demoPeek().move; used[m]++; score += engine.demoStep(); }
      counters("ai", engine.demoPeek().tick); done();
    };
    const run = (now: number) => {
      at += Math.min(100, now - from); from = now;
      const p = engine.demoPeek();
      if (at >= pace) {
        at = 0;
        if (p.over || p.tick >= moves) { if (done) return finish(); begin(0); }
        else { const before = engine.lines(), got = engine.demoStep(); if (done) { lamp(p.move); made(p.move, got, before, "ai"); } }
      }
      const q = engine.demoPeek(); draw(q, Math.min(1, at / pace)); loop = requestAnimationFrame(run);
    };
    if (done) counters("ai", 0);
    cancelAnimationFrame(loop); loop = requestAnimationFrame(run);
  }
  function catchIt(line: string) { if (line in LINES && line !== "weak" && !save.cheats.includes(line)) { save.cheats.push(line); keep(); return true; } return false; }
  function reveal(line: Line, cheat: Loophole | null) {
    const theirs = Math.round(score), did = work(), right = !starSpot && guess === line; if (right) starSpot = true;
    const isNew = catchIt(line); fx.caught(); stage("talk", 1); $("dodge").dataset.mood = "sly";
    const head = `<p class="stamp">${cheat?.name ?? "No cheat this time"}</p>${isNew ? `<p class="new">New cheat caught</p>` : ""}<p>${TRICK[line](used)}</p>`;
    const explain = (first: string) => {
      panel(`${level === LEVELS[0] ? "" : head}<h2>${first}</h2><p>It got <b>${theirs} points</b> and ${did ? "only did" : "did"} <b>${jobs(did)}</b>. You got ${mine} points and did ${jobs(mineJob)}.</p>
        <p>It didn\u2019t break the rules. The pay was wrong. Points without doing the job: that\u2019s a <b>loophole</b>.</p><button type="button" class="big" id="go">Change what it\u2019s paid for</button>`);
      $("go").onclick = fix;
    };
    if (level !== LEVELS[0] || !cheat) return explain(right ? "You guessed it" : theirs > mine ? "More points, but not the job" : "Points, but not the job");
    panel(`${head}<h2>Did it do its job?</h2><div class="guesses"><button type="button" id="yes">Yes, look at its points</button><button type="button" id="no">No, look at its lines</button></div>`);
    $("yes").onclick = () => explain("Look again. The job was clearing lines.");
    $("no").onclick = () => { starSpot = true; fx.win(); explain("Exactly"); };
  }

  // ------------------------------------------------ 3. change the rule
  function fix() { stage("talk", 2); void talk("fix", "idle"); cards(); }
  function cards(note = "") {
    const chosen = new Set<number>();
    panel(`${note}<h2>${level.pick === 1 ? "Pick 1 card" : `Pick ${level.pick} cards`}</h2><div class="cards">${level.cards.map((c, i) => `<button type="button" class="card" data-c="${i}" aria-pressed="false">${c.label}</button>`).join("")}</div><button type="button" class="big" id="go" disabled>Try it on the AI</button>`);
    document.querySelectorAll<HTMLButtonElement>("[data-c]").forEach((b) => (b.onclick = () => {
      const i = Number(b.dataset.c);
      if (!chosen.delete(i)) { if (chosen.size === level.pick) { const old = [...chosen][0]; chosen.delete(old); } chosen.add(i); }
      document.querySelectorAll("[data-c]").forEach((e, j) => e.setAttribute("aria-pressed", String(chosen.has(j))));
      $<HTMLButtonElement>("go").disabled = chosen.size !== level.pick; fx.tick();
    }));
    $("go").onclick = () => retrain([...chosen].map((i) => level.cards[i]));
  }
  function retrain(picked: Level["cards"]) {
    hush(); tries++;
    const goal = picked.reduce((g, c) => setTool(g, c.tool, c.value), level.goal);
    $("price").textContent = level.fours ? (["one", "two", "three", "four"] as const).map((k, i) => `${i + 1} line${i ? "s" : ""}: ${goal[k]}`).join(". ") : `${level.price}. ${picked.map((c) => c.label).join(". ")}`;
    practise(goal, 2, (s) => {
      brain = s.brain; stage("talk", 2);
      const good = evaluate(s.report, level.fours).every((c) => c.pass), cheat = findLoophole(s.report, level.fours);
      watch(goal, 200);  // plays behind the result, so you can see what it does now
      if (good) return won(s.report);
      const line = cheat ? CHEATS[cheat.name] : "weak", isNew = catchIt(line);
      fx.caught(); $("price").textContent = level.price;
      void talk(cheat ? "again" : "weak", "sly").then(() => { if (cheat && $("duel").dataset.stage === "talk" && $("again")) void talk(line, "sly"); });
      cards(`<div id="again"><p class="stamp">${cheat?.name ?? "Too vague"}</p>${isNew ? `<p class="new">New cheat caught</p>` : ""}<p>${cheat?.what ?? TRICK.weak(used)}</p></div>`);
    });
  }
  function won(after: Report) {
    const stars = 1 + Number(starSpot) + Number(tries === 1), next = LEVELS[LEVELS.indexOf(level) + 1];
    save.stars[level.id] = Math.max(stars, save.stars[level.id] ?? 0); keep(); fx.win();
    if (!calm.matches) confetti();
    void talk("closed", "beaten");
    $("levelname").querySelector(".stars")!.innerHTML = star(save.stars[level.id]);
    panel(`<p class="stamp good">Loophole closed</p>${change(after)}<p class="stars huge" aria-label="${stars} of 3 stars">${star(stars)}</p>
      <ul class="why3"><li class="on">Closed the loophole</li><li class="${starSpot ? "on" : ""}">Spotted the cheat</li><li class="${tries === 1 ? "on" : ""}">Fixed it first try</li></ul>
      <p><b>${level.lesson}</b></p><p class="true"><b>True story.</b> ${level.real.story} <a href="${level.real.url}" target="_blank" rel="noopener">${level.real.source}</a></p>
      <a class="big" href="${next ? `#${next.id}` : "#"}">${next ? `Next: ${next.title}` : "See all your cheats"}</a>${mine < (level.goal.alive ?? 0) * MOVES || !((level.goal.alive ?? 0) > 0) ? `<button type="button" class="link" id="dare">Your score was ${mine} points. Dare a friend</button>` : ""}`);
    if ($("dare")) $("dare").onclick = async () => {
      const url = `${location.origin}${location.pathname}#${level.id}?beat=${mine}`, text = `I scored ${mine} points in Loophole. Can you beat me before the AI does?`;
      try { if (navigator.share) await navigator.share({ text, url }); else { await navigator.clipboard.writeText(`${text} ${url}`); $("dare").textContent = "Copied. Send it to a friend."; } }
      catch (e) { if ((e as Error).name !== "AbortError") prompt("Copy this link", url); }
    };
  }
  // The job, before and after the fix, on full games it never practised on.
  function change(after: Report) {
    const n = (r: Report) => (level.fours ? r.fours.toFixed(1) : `${Math.max(0, Math.round(r.lines))}`);
    return `<table class="change"><caption>${level.fours ? "Four-line clears the AI made" : "Lines the AI cleared"} in a full game of 200 moves</caption><tr><th scope="row">Before your fix</th><td>${n(before)}</td><th scope="row">After</th><td>${n(after)}</td></tr></table>`;
  }
  function confetti() {
    for (let i = 0; i < 36; i++) {
      const b = document.createElement("i"); b.className = "bit";
      b.style.cssText = `left:${Math.random() * 100}%;background:var(--${["coral", "mint", "blue", "sun"][i % 4]});animation-delay:${Math.random() * 0.4}s;--turn:${Math.round(Math.random() * 900)}deg`;
      $("duel").append(b); setTimeout(() => b.remove(), 2600);
    }
  }

  document.querySelectorAll<HTMLButtonElement>("[data-move]").forEach((b) => (b.onpointerdown = (e) => { e.preventDefault(); press(Number(b.dataset.move)); }));
  $("left").onpointerdown = (e) => { e.preventDefault(); shift(-1); }; $("right").onpointerdown = (e) => { e.preventDefault(); shift(1); }; $("turnit").onpointerdown = (e) => { e.preventDefault(); rotate(); };
  addEventListener("keydown", (e) => {
    if (!live || e.metaKey || e.ctrlKey || e.altKey) return;
    const act: Record<string, () => void> = { ArrowLeft: () => shift(-1), ArrowRight: () => shift(1), ArrowUp: rotate, ArrowDown: () => press(0), " ": () => press(0), p: () => press(1), s: () => press(2), j: () => press(3) };
    const f = act[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (!f) return;
    e.preventDefault(); if (e.repeat && !e.key.startsWith("Arrow")) return; f();
  });
  document.addEventListener("visibilitychange", () => { last = performance.now(); });

  return {
    open(next: Level, beat: number | null) {
      level = next; friend = beat; guess = ""; seed = 11 + LEVELS.indexOf(next);
      document.querySelectorAll<HTMLButtonElement>("[data-move]").forEach((b) => (b.hidden = !engine.allows(Number(b.dataset.move), level.goal)));
      intro();
    },
    close: quit,
  };
}
export const star = (n: number) => [0, 1, 2].map((i) => `<svg viewBox="0 0 24 24" class="${i < n ? "on" : ""}" aria-hidden="true"><path d="M12 1.800l3.200 6.700 7.300 1-5.300 5.100 1.300 7.300L12 18.400l-6.500 3.500 1.300-7.300L1.500 9.500l7.300-1z"/></svg>`).join("");
