// Talks to the C++ engine. A goal is a list of 13 numbers: ten payments, then three limits.
export const KEYS = ["one", "two", "three", "four", "alive", "piece", "busy", "hole", "tall", "lose", "pause", "spin", "junk"] as const;
export type Key = (typeof KEYS)[number];
export type Goal = Partial<Record<Key, number>>;
export type Report = { paid: number; pieces: number; lines: number; junkLines: number; lost: number; pause: number; spin: number; junk: number; fours: number };
export type Next = { move: number; turn: number; x: number; y: number; kind: number; next: number; tick: number; over: number };

export const TURNS = 200, ROUNDS = 25, AGENTS = 4, W = 10, H = 20;

export async function loadEngine(bytes: BufferSource) {
  const { instance } = await WebAssembly.instantiate(bytes, {});
  const x = instance.exports as any;
  const floats = (at: number, n: number) => new Float32Array(x.memory.buffer, at, n);
  return {
    setGoal(goal: Goal) {
      floats(x.goalAt(), 13).set(KEYS.map((k, i) => goal[k] ?? (i < 10 ? 0 : -1)));
      x.setGoal();
    },
    start: (seed: number) => x.trainStart(seed) as void,
    // The first few players the next practice round will try.
    tries: (n: number) => Array.from({ length: n }, (_, i) => { x.trainTry(i); return Array.from(floats(x.brainAt(), 15)); }),
    learn: () => x.trainStep() as void,
    brain: () => Array.from(floats(x.brainAt(), 15)),
    setBrain: (b: number[]) => floats(x.brainAt(), 15).set(b),
    exam(seed: number, games: number): Report {
      x.exam(seed, games);
      const [paid, pieces, lines, junkLines, lost, pause, spin, junk, , , , fours] = floats(x.reportAt(), 12);
      return { paid, pieces, lines, junkLines, lost, pause, spin, junk, fours };
    },
    demoStart: (seed: number) => x.demoStart(seed) as void,
    demoStep: () => x.demoStep() as number,
    demoPeek(): Next {
      x.demoPeek();
      const [move, turn, x0, y, kind, next, tick, over] = new Int32Array(x.memory.buffer, x.viewAt(), 8);
      return { move, turn, x: x0, y, kind, next, tick, over };
    },
    fill: (rows: number, well: boolean) => x.demoFill(rows, +well) as void,
    land: (turn: number, x0: number) => x.demoLand(turn, x0) as number,
    act: (move: number, turn: number, x0: number) => x.demoAct(move, turn, x0) as number,
    allows: (move: number, goal: Goal) => move === 0 || goal[(["pause", "spin", "junk"] as const)[move - 1]] !== 0,
    lines: () => x.demoLines() as number,
    real: () => x.demoReal() as number,
    fours: () => x.demoFours() as number,
    turns: (kind: number) => x.shapeTurns(kind) as number,
    width: (kind: number, turn: number) => x.shapeWidth(kind, turn) as number,
    paint: () => new Uint8Array(x.memory.buffer, x.paintAt(), W * H),
    shape: (kind: number, turn: number) => [0, 1, 2, 3].map((r) => x.shapeRow(kind, turn, r) as number),
  };
}
export type Engine = Awaited<ReturnType<typeof loadEngine>>;
