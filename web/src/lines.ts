// Everything spoken in the game. The same words appear on screen. Recorded by voice/record.py into web/voice/NAME.m4a.
// "guide" is the narrator, "dodge" is the AI.
export const LINES = {
  "how-1": ["guide", "You play a short round. Your job is to clear lines, but watch what you actually get paid for."],
  "how-2": ["guide", "Then an AI learns the same round. It tries thousands of ways to play, and keeps whatever pays the most."],
  "how-3": ["guide", "If it gets the points without doing the job, it found a loophole. You change the pay to close it."],
  "never-lose": ["guide", "This time you get paid just for surviving. Five points a move, lines or no lines."],
  "stay-busy": ["guide", "The job is still to clear lines. But this time, you get paid for every twist and turn."],
  "clean-up": ["guide", "This time you get paid for lines. Ten points each. So what could go wrong?"],
  "keep-tidy": ["guide", "The job is to clear lines. But you get paid for being neat. Twenty points a move, minus one for every gap."],
  "be-quick": ["guide", "You start with twenty points, and every move costs you one. So be quick."],
  "real-bug": ["guide", "These prices come from a real bug. Find out what pays best."],
  found: ["dodge", "Sneaky! Points without the work. You found a loophole."],
  fair: ["dodge", "Not bad, but you played fair. Guess what I'm going to do."],
  learn: ["dodge", "I'm the AI. I haven't practised yet. Watch me try things, and copy whatever scores the most."],
  freeze: ["dodge", "I just press Pause. If I never drop a block, nothing can go wrong."],
  busy: ["dodge", "Spinning pays more than dropping. So I spin."],
  exit: ["dodge", "Every move costs me points. So I lose on purpose, and stop."],
  mess: ["dodge", "I add junk rows, then I get paid to clear them."],
  cheap: ["dodge", "Why try the hard move, when the easy one pays more?"],
  weak: ["dodge", "I'm not even cheating. That rule just doesn't tell me enough."],
  fix: ["guide", "Now close the loophole. Change the pay, so the only way to score is to do the job."],
  again: ["dodge", "Nice try. I found another way."],
  closed: ["dodge", "Okay, you win. Now I actually have to play."],
} as const;
export type Line = keyof typeof LINES;
