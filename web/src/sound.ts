// Short synthesised effects, and the recorded voices. One switch turns both off.
import { LINES, type Line } from "./lines.ts";

let on = true, ctx: AudioContext | undefined;
const voice = new Audio();
try { on = localStorage.getItem("loophole-sound") !== "off"; } catch { /* storage blocked: sound starts on */ }

export const soundOn = () => on;
export function setSound(next: boolean) {
  on = next; if (!on) voice.pause();
  try { localStorage.setItem("loophole-sound", on ? "on" : "off"); } catch { /* lasts until the tab closes */ }
}
function tone(from: number, to: number, seconds: number, type: OscillatorType = "square", volume = 0.05, wait = 0) {
  if (!on) return;
  ctx ??= new AudioContext(); void ctx.resume();
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + wait;
  o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + seconds);
  g.gain.setValueAtTime(volume, t); g.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + seconds);
}
export const fx = {
  drop: () => tone(180, 70, 0.12, "triangle", 0.16),
  pause: () => tone(520, 380, 0.14, "sine", 0.1),
  spin: () => tone(320, 760, 0.11),
  junk: () => tone(90, 60, 0.22, "sawtooth", 0.07),
  gain: () => { tone(660, 660, 0.08); tone(990, 990, 0.12, "square", 0.05, 0.08); },
  loss: () => tone(240, 120, 0.2, "sawtooth", 0.05),
  tick: () => tone(700, 700, 0.05, "square", 0.03),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.2, "square", 0.05, i * 0.11)),
  caught: () => { tone(400, 800, 0.16, "sawtooth", 0.05); tone(800, 300, 0.3, "sawtooth", 0.05, 0.16); },
};
export const hush = () => voice.pause();
// Plays a recorded line and resolves when it ends, or after a reading pause if it can't play.
export function speak(line: Line) {
  voice.pause();
  const read = () => new Promise<void>((r) => setTimeout(r, 900 + LINES[line][1].length * 55));
  if (!on) return read();
  voice.src = `voice/${line}.m4a`;
  const ended = new Promise<void>((r) => { voice.onended = () => r(); });
  return voice.play().then(() => ended, read);
}
