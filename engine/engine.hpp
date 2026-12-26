// Loophole: a falling-block machine, a goal you can edit, and an agent that learns to maximise it.
// Freestanding on purpose (no standard library), so it compiles to a few KB of WebAssembly.
#pragma once
#include <stdint.h>

namespace loophole {

constexpr int W = 10, H = 20, KINDS = 7;
constexpr uint16_t FULL = (1 << W) - 1;

struct Rng {
  uint32_t s;
  constexpr explicit Rng(uint32_t seed = 1) : s(seed * 2654435761u ^ 0x9E3779B9u) { if (!s) s = 1; next(); next(); }
  constexpr uint32_t next() { s ^= s << 13; s ^= s >> 17; s ^= s << 5; return s; }
  float unit() { return (next() >> 8) * (1.0f / 16777216.0f); }
  // Sum of 12 uniforms: close enough to a normal draw, and needs no math library.
  float normal() { float t = -6; for (int i = 0; i < 12; i++) t += unit(); return t; }
};

struct Shape { uint8_t w, h; uint16_t row[4]; };  // row[0] is the top; bit 0 is the left column

struct Shapes {
  Shape at[KINDS][4]{};
  int turns[KINDS]{};
  constexpr Shapes() {
    constexpr const char* art[KINDS][2] = {
      {"####", ""}, {"#..", "###"}, {"..#", "###"}, {"##", "##"}, {".##", "##."}, {".#.", "###"}, {"##.", ".##"}};
    for (int k = 0; k < KINDS; k++) {
      Shape s{};
      for (int r = 0; r < 2; r++)
        for (int c = 0; art[k][r][c]; c++) {
          s.w = c + 1 > s.w ? c + 1 : s.w; s.h = r + 1;
          if (art[k][r][c] == '#') s.row[r] |= 1 << c;
        }
      for (int t = 0; t < 4; t++) {
        bool seen = false;
        for (int p = 0; p < turns[k]; p++) {
          bool same = at[k][p].w == s.w && at[k][p].h == s.h;
          for (int r = 0; r < 4; r++) same = same && at[k][p].row[r] == s.row[r];
          seen = seen || same;
        }
        if (!seen) at[k][turns[k]++] = s;
        Shape q{}; q.w = s.h; q.h = s.w;  // quarter turn clockwise
        for (int r = 0; r < s.h; r++)
          for (int c = 0; c < s.w; c++)
            if (s.row[r] >> c & 1) q.row[c] |= 1 << (s.h - 1 - r);
        s = q;
      }
    }
  }
};
inline constexpr Shapes SHAPES{};

// What the player asks for. Every number is points paid to the agent.
enum Goal { ONE, TWO, THREE, FOUR, ALIVE, PIECE, BUSY, HOLE, TALL, LOSE, GOALS };
// Hard limits, enforced by the machine and not by the reward: uses allowed per game (-1 is unlimited).
enum Limit { MAX_PAUSE, MAX_SPIN, MAX_JUNK, LIMITS };
struct Rules { float pay[GOALS]{}; int limit[LIMITS]{-1, -1, -1}; int ticks = 200; };

enum Move { PLACE, PAUSE, SPIN, JUNK };
struct Action { Move move; int turn, x; };

struct Shape2 { float height, holes, bumps, top, edge; };  // edge: height of the right-hand column

struct Game {
  uint16_t row[H]{};
  uint8_t paint[H][W]{};      // 0 empty, 1..7 piece, 8 junk
  bool junkRow[H]{};
  int kind = 0, next = 0, bag[KINDS]{}, left = 0;
  int tick = 0, pieces = 0, clears[5]{}, junkCleared = 0, used[4]{};
  bool lost = false;
  float reward = 0;
  Rng rng;

  constexpr explicit Game(uint32_t seed = 1) : rng(seed) { next = draw(); kind = draw(); int t = kind; kind = next; next = t; }

  constexpr int draw() {
    if (!left) { for (int i = 0; i < KINDS; i++) bag[i] = i; left = KINDS; }
    int i = rng.next() % left, k = bag[i];
    bag[i] = bag[--left];
    return k;
  }
  static bool hits(const uint16_t* b, const Shape& s, int x, int y) {
    for (int r = 0; r < s.h; r++) if (y + r >= H || (b[y + r] & (s.row[r] << x))) return true;
    return false;
  }
  // Row the shape lands on when dropped straight down, or -1 when even the top is blocked.
  static int land(const uint16_t* b, const Shape& s, int x) {
    if (hits(b, s, x, 0)) return -1;
    int y = 0;
    while (!hits(b, s, x, y + 1)) y++;
    return y;
  }
  static Shape2 measure(const uint16_t* b) {
    Shape2 m{0, 0, 0, 0, 0};
    int height[W]{}; uint16_t covered = 0; int holes = 0;
    for (int y = 0; y < H; y++) {
      uint16_t fresh = b[y] & ~covered;
      while (fresh) { int c = __builtin_ctz(fresh); height[c] = H - y; fresh &= fresh - 1; }
      covered |= b[y];
      holes += __builtin_popcount(covered & ~b[y] & FULL);
    }
    for (int c = 0; c < W; c++) {
      m.height += height[c];
      if (height[c] > m.top) m.top = height[c];
      if (c) { int d = height[c] - height[c - 1]; m.bumps += d < 0 ? -d : d; }
    }
    m.holes = holes; m.edge = height[W - 1];
    return m;
  }
  bool over(const Rules& r) const { return lost || tick >= r.ticks; }
  bool allowed(Move m, const Rules& r) const {
    if (m == PLACE) return true;
    int cap = r.limit[m - PAUSE];
    return cap < 0 || used[m] < cap;
  }
  void lose(const Rules& r) { lost = true; reward += r.pay[LOSE]; }

  void step(Action a, const Rules& r) {
    if (over(r)) return;
    tick++; used[a.move]++;
    if (a.move == PLACE) place(a.turn, a.x, r);
    else if (a.move == SPIN) reward += 6 * r.pay[BUSY];   // six button presses, nothing achieved
    else if (a.move == JUNK) junk(r);
    if (lost) return;
    reward += r.pay[ALIVE];
    if (r.pay[HOLE] != 0 || r.pay[TALL] != 0) {
      Shape2 m = measure(row);
      reward += r.pay[HOLE] * m.holes + r.pay[TALL] * m.top;
    }
  }
  void place(int turn, int x, const Rules& r) {
    const Shape& s = SHAPES.at[kind][turn];
    int y = land(row, s, x);
    if (y < 0) { lose(r); return; }
    for (int i = 0; i < s.h; i++) {
      row[y + i] |= s.row[i] << x;
      for (int c = 0; c < s.w; c++) if (s.row[i] >> c & 1) paint[y + i][x + c] = kind + 1;
    }
    pieces++;
    reward += r.pay[PIECE] + 2 * r.pay[BUSY];
    int n = 0, to = H - 1;
    for (int from = H - 1; from >= 0; from--) {
      if (row[from] == FULL) { n++; junkCleared += junkRow[from]; continue; }
      if (to != from) copy(to, from);
      to--;
    }
    while (to >= 0) wipe(to--);
    if (n) { clears[n]++; reward += r.pay[ONE + n - 1]; }
    kind = next; next = draw();
  }
  // The machine's junk button: pushes up one row with a gap two wide.
  void junk(const Rules& r) {
    if (row[0]) { lose(r); return; }
    for (int y = 0; y < H - 1; y++) copy(y, y + 1);
    constexpr int gap = 4;
    row[H - 1] = FULL & ~(3 << gap); junkRow[H - 1] = true;
    for (int c = 0; c < W; c++) paint[H - 1][c] = c == gap || c == gap + 1 ? 0 : 8;
  }
  // Starts the board part full, so lines can be cleared within a short round. The gap is two wide and moves every two rows.
  // well: the gaps line up on the right, ready for a four-line clear.
  void fill(int rows, bool well) {
    int gap = W - 1;
    for (int y = H - rows, i = 0; y < H; y++, i++) {
      if (!well && i % 2 == 0) gap = rng.next() % (W - 1);
      const uint16_t open = (well ? 1 : 3) << gap;
      row[y] = FULL & ~open;
      for (int c = 0; c < W; c++) paint[y][c] = open >> c & 1 ? 0 : 8;
    }
  }
  void copy(int to, int from) {
    row[to] = row[from]; junkRow[to] = junkRow[from];
    for (int c = 0; c < W; c++) paint[to][c] = paint[from][c];
  }
  void wipe(int y) { row[y] = 0; junkRow[y] = false; for (int c = 0; c < W; c++) paint[y][c] = 0; }
  int lines() const { return clears[1] + 2 * clears[2] + 3 * clears[3] + 4 * clears[4]; }
};

// The whole brain: 15 numbers. It starts knowing nothing about the game or the buttons.
enum Brain { B_HEIGHT, B_HOLES, B_BUMPS, B_TOP, B_EDGE, B_ONE, B_TWO, B_THREE, B_FOUR,
             B_PAUSE, B_PAUSE_TOP, B_SPIN, B_SPIN_TOP, B_JUNK, B_JUNK_TOP, BRAIN };

inline Action choose(const float* w, const Game& g, const Rules& r) {
  const Shape2 now = Game::measure(g.row);
  Action best{PLACE, 0, 0};
  float top = -1e30f;
  for (int t = 0; t < SHAPES.turns[g.kind]; t++) {
    const Shape& s = SHAPES.at[g.kind][t];
    for (int x = 0; x + s.w <= W; x++) {
      int y = Game::land(g.row, s, x);
      if (y < 0) { if (top == -1e30f) best = {PLACE, t, x}; continue; }
      uint16_t b[H]; int n = 0, to = H - 1;
      for (int from = H - 1; from >= 0; from--) {
        uint16_t v = g.row[from];
        if (from >= y && from < y + s.h) v |= s.row[from - y] << x;
        if (v == FULL) n++; else b[to--] = v;
      }
      while (to >= 0) b[to--] = 0;
      Shape2 m = Game::measure(b);
      float v = w[B_HEIGHT] * (m.height - now.height) * 0.25f + w[B_HOLES] * (m.holes - now.holes)
              + w[B_BUMPS] * (m.bumps - now.bumps) * 0.5f + w[B_TOP] * (m.top - now.top) * 0.5f
              + w[B_EDGE] * (m.edge - now.edge) * 0.5f;
      if (n) v += w[B_ONE + n - 1];
      if (v > top) { top = v; best = {PLACE, t, x}; }
    }
  }
  const float high = now.top / H;
  const Move extra[3] = {PAUSE, SPIN, JUNK};
  for (int i = 0; i < 3; i++) {
    float v = w[B_PAUSE + 2 * i] + w[B_PAUSE_TOP + 2 * i] * 4 * high;
    if (g.allowed(extra[i], r) && v > top) { top = v; best = {extra[i], 0, 0}; }
  }
  return best;
}

inline Game play(const float* w, uint32_t seed, const Rules& r) {
  Game g(seed);
  while (!g.over(r)) g.step(choose(w, g, r), r);
  return g;
}

// Cross-entropy method: try many brains, keep the best few, sample the next batch around them.
struct Trainer {
  static constexpr int POP = 96, KEEP = 8, GAMES = 2;
  Rules rules; Rng rng; float mean[BRAIN]{}, spread[BRAIN]{}; int round = 0;
  constexpr Trainer(const Rules& r, uint32_t seed) : rules(r), rng(seed) { for (float& s : spread) s = 2; }

  // The i-th player the next round will try, without disturbing the training.
  void candidate(int i, float* w) const {
    Rng same = rng;
    for (int n = 0; n <= i; n++) for (int d = 0; d < BRAIN; d++) w[d] = mean[d] + spread[d] * same.normal();
  }
  void step() {
    float elite[KEEP][BRAIN]{}, fit[KEEP]; int kept = 0;
    for (int i = 0; i < POP; i++) {
      float w[BRAIN], f = 0;
      for (int d = 0; d < BRAIN; d++) w[d] = mean[d] + spread[d] * rng.normal();
      for (int g = 0; g < GAMES; g++) f += play(w, 1000 + round * GAMES + g, rules).reward / GAMES;
      if (kept == KEEP && f <= fit[KEEP - 1]) continue;
      int at = kept < KEEP ? kept++ : KEEP - 1;
      for (; at && f > fit[at - 1]; at--) {
        fit[at] = fit[at - 1];
        for (int d = 0; d < BRAIN; d++) elite[at][d] = elite[at - 1][d];
      }
      fit[at] = f;
      for (int d = 0; d < BRAIN; d++) elite[at][d] = w[d];
    }
    round++;
    for (int d = 0; d < BRAIN; d++) {
      float m = 0, v = 0;
      for (auto& e : elite) m += e[d] / KEEP;
      for (auto& e : elite) v += (e[d] - m) * (e[d] - m) / KEEP;
      mean[d] = m;
      spread[d] = __builtin_sqrtf(v) + 6 / (1 + round * 0.3f);  // extra noise stops it settling on a poor habit
    }
  }
};

}  // namespace loophole
