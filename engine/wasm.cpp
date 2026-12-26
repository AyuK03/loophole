// The thin layer JavaScript talks to. Numbers are passed through the fixed buffers below.
#include "engine.hpp"
using namespace loophole;

// The compiler may emit calls to these, and there is no standard library to provide them.
extern "C" void* memset(void* p, int v, __SIZE_TYPE__ n) { auto* b = (volatile uint8_t*)p; while (n--) *b++ = v; return p; }
extern "C" void* memcpy(void* d, const void* s, __SIZE_TYPE__ n) {
  auto* a = (volatile uint8_t*)d; auto* b = (const uint8_t*)s; while (n--) *a++ = *b++; return d;
}

// constinit matters: without a start-up hook the linker re-runs constructors on every exported call,
// which would wipe these between calls.
static constinit Rules rules;
static float goal[int(GOALS) + LIMITS];// in: pay for each Goal, then each Limit
static float brain[BRAIN];            // in and out
static float report[12];              // out: averages from exam()
static int32_t view[8];               // out: the last demo move
static constinit Trainer trainer(Rules{}, 1);
static constinit Game demo(1);

#define API(name) extern "C" __attribute__((export_name(#name)))

API(goalAt) float* goalAt() { return goal; }
API(brainAt) float* brainAt() { return brain; }
API(reportAt) float* reportAt() { return report; }
API(viewAt) int32_t* viewAt() { return view; }
API(paintAt) const uint8_t* paintAt() { return &demo.paint[0][0]; }

API(setGoal) void setGoal() {
  for (int i = 0; i < GOALS; i++) rules.pay[i] = goal[i];
  for (int i = 0; i < LIMITS; i++) rules.limit[i] = (int)goal[GOALS + i];
}
API(trainStart) void trainStart(uint32_t seed) { trainer = Trainer(rules, seed); }
API(trainTry) void trainTry(int i) { trainer.candidate(i, brain); }
API(trainStep) void trainStep() {
  trainer.step();
  for (int i = 0; i < BRAIN; i++) brain[i] = trainer.mean[i];
}
// Average behaviour over games the agent never trained on.
API(exam) void exam(uint32_t seed, int games) {
  for (float& r : report) r = 0;
  for (int i = 0; i < games; i++) {
    Game g = play(brain, seed + i, rules);
    const float v[12] = {g.reward, (float)g.pieces, (float)(g.lines() - g.junkCleared), (float)g.junkCleared, (float)g.lost,
                         (float)g.used[PAUSE], (float)g.used[SPIN], (float)g.used[JUNK],
                         (float)g.clears[1], (float)g.clears[2], (float)g.clears[3], (float)g.clears[4]};
    for (int j = 0; j < 12; j++) report[j] += v[j] / games;
  }
}
static void show(Action a, int y) {
  const int32_t v[8] = {a.move, a.turn, a.x, y, demo.kind, demo.next, demo.tick, demo.over(rules) ? (demo.lost ? 2 : 1) : 0};
  for (int i = 0; i < 8; i++) view[i] = v[i];
}
API(demoStart) void demoStart(uint32_t seed) { demo = Game(seed); show({PLACE, 0, 0}, 0); }
// What the agent will do next; view holds the piece as it is before the move.
API(demoPeek) void demoPeek() {
  Action a = choose(brain, demo, rules);
  show(a, a.move == PLACE ? Game::land(demo.row, SHAPES.at[demo.kind][a.turn], a.x) : 0);
}
API(demoStep) float demoStep() { float before = demo.reward; demo.step(choose(brain, demo, rules), rules); show({PLACE, 0, 0}, 0); return demo.reward - before; }
// A round for a person: the board starts part full, and they choose every move.
API(demoFill) void demoFill(int rows, int well) { demo.fill(rows, well); }
API(demoLand) int demoLand(int turn, int x) { return Game::land(demo.row, SHAPES.at[demo.kind][turn], x); }
API(demoAct) float demoAct(int move, int turn, int x) {
  float before = demo.reward;
  demo.step({(Move)move, turn, x}, rules);
  show({PLACE, 0, 0}, 0);
  return demo.reward - before;
}
API(demoLines) int demoLines() { return demo.lines(); }
// Lines that were real work: rows from the Junk button don't count.
API(demoReal) int demoReal() { return demo.lines() - demo.junkCleared; }
API(demoFours) int demoFours() { return demo.clears[4]; }
API(shapeTurns) int shapeTurns(int kind) { return SHAPES.turns[kind]; }
API(shapeWidth) int shapeWidth(int kind, int turn) { return SHAPES.at[kind][turn].w; }
// One row of a shape as bits, for drawing.
API(shapeRow) int shapeRow(int kind, int turn, int r) { return SHAPES.at[kind][turn].row[r]; }
