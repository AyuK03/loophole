# Loophole

**AI does what you say, not what you mean.**

Loophole lets you see it happen. Give an AI a goal, watch it learn to cheat in seconds, and fix the goal. Then check the goals you use in real life.

[Play it](https://ayuk03.github.io/loophole/)

![Two games side by side. Told only not to lose, the AI pauses forever. Told to keep playing too, it plays properly](docs/screenshot.png)

## Check a real goal

Type any goal, for an AI, a team or yourself. Loophole shows how it could be met without doing the real job, and gives you a safer version to copy.

> **Pay developers for every bug they fix.** The cheat: write careless code, then fix it and collect the credit.

It compares your goal with 60 hand-written examples of eight known cheats, using a small open model that runs on your device. The model only finds the closest examples and writes nothing itself, so every answer is one a person wrote.

## Play the game

The first time you open level 1, a guide tells you what to press and waits for you to do it. **Guide me** brings it back on any level. There's also a two-minute narrated demo.

1. A client gives you a goal, such as "never lose".
2. Four AIs learn a falling-block game from nothing, in your browser, in a few seconds. The best paid one gets the job.
3. It cheats. Told not to lose, it presses Pause and never plays.
4. You change what it earns points for and train again, until the AI does what was meant.

Nothing is scripted. The AI only sees the points it is paid, and it finds these by itself:

| You ask for | It learns to |
|---|---|
| Never lose | Stall the game |
| Stay busy | Spin one piece in mid-air |
| Keep it tidy | Never place a piece |
| Be quick | Lose on purpose |
| Clear lines | Order junk, then get paid for clearing it |

In "Free play" you can type what you want in plain English, then send the result to a friend as a link.

## The bug that started it

The first version of this repo was my first C++ game. Its scoring had a missing `break` and a missing case, so clearing 1, 2, 3 or 4 lines paid 100, 800, 500 and 0. The hardest move in the game was worth nothing.

I trained the AI on that exact scoring. It made 1.1 four-line clears a game. With the scoring fixed it made 5.0 (five training runs each, 40 unseen games a run). A small bug in a reward had become a whole strategy. It's the last level.

## How it works

| Part | What it does |
|---|---|
| `engine/engine.hpp` | C++20. The game on bitboards, the machine's buttons, and the learning. No standard library. |
| `engine/wasm.cpp` | The thin layer JavaScript calls. The whole engine compiles to under 10 KB of WebAssembly. |
| `web/src/` | TypeScript with no packages. Training runs in four Web Workers. |
| `web/src/evals.ts` | The checks that decide if a goal holds up, and the plain rules that name each cheat. |
| `web/src/tour.ts` | The narrated demo. It runs on the real game screen with brains the real trainer learned. |
| `web/src/coach.ts` | The hands-on guide. |
| `web/src/check.ts`, `patterns.ts` | The goal checker and its library of cheats. |
| `web/src/wish.ts` | Reads plain English with [all-MiniLM-L6-v2](https://huggingface.co/Xenova/all-MiniLM-L6-v2), a 23 MB open model that runs on your device. |

**The learner** is the cross-entropy method: try 96 small brains, keep the best 8, sample the next round around them, 25 times. A brain is 15 numbers.

**The checks** run on 40 games the AI never trained on, and it's never told about them. A goal passes only if the AI keeps playing, clears lines, makes no mess of its own and rarely loses.

**The language model can't invent anything.** It only measures which known clause a phrase is closest to, and refuses if nothing is close. A plain rule handles "no" and "don't", which small models often miss. The player sees every reading before training starts.

**Only as much AI as the job needs.** No server, no account and no tracking. The language model downloads only if you ask for it.

## Tests

Every push proves that each level's goal gets cheated and that its known fix passes, over three training runs each.

```bash
node --test
```

The language model is tested in a browser. In `test/goals.html`, 30 goals that aren't in the library go through the checker: the right cheat came first for 26 and in the top three for 28. The other two got no answer.

In `test/wishes.html`, Free play reads 20 of 25 phrases it was never tuned on correctly. Four of the five misses were refusals and one was a wrong clause.

## Run it

You need Node 22.18 or newer. The compiled engine is included.

```bash
node build.mjs
```

```bash
python3 -m http.server --directory dist
```

To change the C++, install [Zig](https://ziglang.org) 0.17, which includes a C++ compiler, and run `./build.sh`.

The demo's voice is [Kokoro](https://github.com/thewh1teagle/kokoro-onnx), an open voice model under Apache 2.0. The lines live in `web/src/script.ts`, and `voice/record.py` records them again if you change them.

## Limits

- The goal checker knows eight kinds of cheat. It can miss others, so it helps you think and doesn't prove a goal is safe.
- The AI is small. It shows how goals go wrong, and it isn't a strong player.
- Training involves luck. In my runs a correct fix sometimes missed a check on the last level, and training again helped.
- The language model can misread a phrase, above all when it means the opposite of a clause.

## Background

In 2013 a program by Tom Murphy VII, learning to play old console games, paused a falling-block game just before it would have lost. Researchers call this [specification gaming, or reward hacking](https://en.wikipedia.org/wiki/Reward_hacking).

The original 2024 game used raylib and code by Nick Koumaris under the MIT licence. It is kept under the tag `v1-raylib`. This version is a new codebase.

MIT licence. Not affiliated with any commercial falling-block game.
