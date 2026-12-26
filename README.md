# Loophole

**Can you out-cheat an AI?**

A free browser game for ages 14 to 16. Play a round, watch a real AI learn to cheat it, then close the loophole.

[Play it](https://ayuk03.github.io/loophole/). No sign-up, no download, works on a phone.

![The start of the game. Paid only for not losing, one AI presses Pause forever. Paid for playing too, another does the job](docs/screenshot.png)

## Who it's for

| Who | What they get |
|---|---|
| **Students aged 14 to 16** (the main players) | Six levels of about two minutes each. No coding or AI knowledge needed. |
| **Teachers** | A hands-on way into reinforcement learning, AI ethics and testing a model, with nothing to install and no student accounts. |
| **Anyone who sets goals** | A checker that shows how a real goal could be cheated. |

Why this age? They already use AI every day, and school is starting to teach it. [CBSE's Class 10 AI syllabus for 2026-27](https://cbseacademic.nic.in/web_material/Curriculum27/Sec/417-AI-X.pdf) covers reinforcement learning, ethical frameworks and evaluating models. Europe's [AI literacy framework for schools](https://education.ec.europa.eu/whats-new/news/new-ai-literacy-framework-helps-schools-prepare-learners-for-the-age-of-artificial-intelligence) came out in June 2026. This is an independent project, and neither body endorses it.

## How a level works

The job never changes: **clear lines**. But each level pays for something slightly different, and that gap is the loophole.

1. **You play.** You get 20 moves. The screen keeps two scores: your points, and the lines you really cleared.
2. **The AI learns.** You see its first players press things at random, then the copies of the best ones, then the last practice round. The best AI plays your round.
3. **You fix the pay.** Pick a card and the AI trains again. A weak card just gets you a new cheat. A good one shows up as real lines cleared.

For example, level 1 pays +20 for every move and takes 1 away for every gap in the pile. Random players average about −200. After 25 rounds of practice, the AI scores a perfect 400 by pressing Pause every time. It clears no lines at all.

**Cheating here means getting the points without doing the job.** The AI doesn't break any rules. The pay was wrong.

Nothing is scripted. The AI only sees the points it is paid, and it finds these by itself:

| It gets paid for | It learns to |
|---|---|
| Leaving no gaps | Never drop a block |
| Every twist and turn | Spin one block in mid-air |
| Every line | Make junk rows, then clear those |
| Surviving | Stall the game |
| Being quick | Lose on purpose |

This is called reward hacking, and it happens in real AI systems. Each level ends with a true story and its source. You can earn three stars a level, collect the five cheats, and dare a friend to beat your score.

## Designed for people who don't want to read

Nielsen Norman Group [tested websites with 100 teenagers](https://www.nngroup.com/articles/usability-of-websites-for-teenagers/). They had little patience, disliked long text and were put off by anything babyish. So:

- The rules are spoken aloud, and each screen asks for one thing.
- You play first. The explanation comes after you've seen the cheat.
- The strange buttons arrive one at a time, one per level.
- Dodge, the AI, talks like a rival and not like a teacher.
- Sound can be switched off, motion follows your device's setting, and a keyboard or touch both work.

I haven't tested it with a class yet. If you try it with students, please [open an issue](https://github.com/AyuK03/loophole/issues) and tell me what happened.

## Two more tools

**Check a goal.** Type any goal and see how someone could cheat it, with a safer version to copy.

> **Pay developers for every bug they fix.** The cheat: write careless code, then fix it and collect the credit.

It compares your goal with 60 hand-written examples of eight known cheats, using a small open model that runs on your device. The model only finds the closest examples and writes nothing itself.

**The lab.** Set your own points, or type what you want in plain English, then train an AI on it and share the rule as a link.

## The bug that started it

The first version of this repo was my first C++ game. Its scoring had a missing `break` and a missing case, so clearing 1, 2, 3 or 4 lines paid 100, 800, 500 and 0. The hardest move in the game was worth nothing.

I trained the AI on that exact scoring. It made 1.1 four-line clears a game. With the scoring fixed it made 5.0 (five training runs each, 40 unseen games a run). A small bug in a reward had become a whole strategy. It's the last level.

## How it works

| Part | What it does |
|---|---|
| `engine/engine.hpp` | C++20. The game on bitboards, the machine's buttons, and the learning. No standard library. |
| `engine/wasm.cpp` | The thin layer JavaScript calls. The whole engine compiles to about 11 KB of WebAssembly. |
| `web/src/` | TypeScript with no packages. Training runs in four Web Workers. |
| `web/src/evals.ts` | The checks that decide if a goal holds up, and the plain rules that name each cheat. |
| `web/src/duel.ts` | A level from start to finish: your turn, the AI's turn, the cards. |
| `web/src/levels.ts` | The six rules, their cards and the true stories. |
| `web/src/learn.ts` | Runs the four learners and picks the best paid one. |
| `web/src/lab.ts` | The lab. |
| `web/src/check.ts`, `patterns.ts` | The goal checker and its library of cheats. |
| `web/src/wish.ts` | Reads plain English with [all-MiniLM-L6-v2](https://huggingface.co/Xenova/all-MiniLM-L6-v2), a 23 MB open model that runs on your device. |

**The learner** is the cross-entropy method: try 96 small brains, keep the best 8, sample the next round around them, 25 times. A brain is 15 numbers.

**The checks** run on 40 games the AI never trained on, and it's never told about them. A goal passes only if the AI keeps playing, clears lines, makes no mess of its own and rarely loses.

**The language model can't invent anything.** It only measures which known clause a phrase is closest to, and refuses if nothing is close. A plain rule handles "no" and "don't", which small models often miss. The player sees every reading before training starts.

**Only as much AI as the job needs.** No server, no account and no tracking. The language model downloads only if you ask for it.

## Tests

Every push proves that each level's rule gets cheated, that a set of its cards fixes it, and that the fix holds over three training runs.

```bash
node --test
```

The language model is tested in a browser. In `test/goals.html`, 30 goals that aren't in the library go through the checker: the right cheat came first for 26 and in the top three for 28. The other two got no answer.

In `test/wishes.html`, the lab reads 20 of 25 phrases it was never tuned on correctly. Four of the five misses were refusals and one was a wrong clause.

## Run it

You need Node 22.18 or newer. The compiled engine is included.

```bash
node build.mjs
```

```bash
python3 -m http.server --directory dist
```

To change the C++, install [Zig](https://ziglang.org) 0.17, which includes a C++ compiler, and run `./build.sh`.

Both voices are [Kokoro](https://github.com/thewh1teagle/kokoro-onnx), an open voice model under Apache 2.0. The lines live in `web/src/lines.ts`, and `voice/record.py` records them again if you change them.

## Limits

- The goal checker knows eight kinds of cheat. It can miss others, so it helps you think and doesn't prove a goal is safe.
- It hasn't been tried with a class yet.
- The AI is small. It shows how goals go wrong, and it isn't a strong player.
- Training involves luck. In my runs a correct fix sometimes missed a check on the last level, and training again helped.
- The language model can misread a phrase, above all when it means the opposite of a clause.

## Background

In 2013 a program by Tom Murphy VII, learning to play old console games, paused a falling-block game just before it would have lost. Researchers call this [specification gaming, or reward hacking](https://en.wikipedia.org/wiki/Reward_hacking).

The original 2024 game used raylib and code by Nick Koumaris under the MIT licence. It is kept under the tag `v1-raylib`. This version is a new codebase.

MIT licence. Not affiliated with any commercial falling-block game.
