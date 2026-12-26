// Everything spoken in the game. The same words appear on screen. Recorded by voice/record.py into web/voice/NAME.m4a.
// "guide" is the narrator, "dodge" is the AI.
export const LINES = {
  "how-1": ["guide", "First, you play as the AI. Grab points any way you can. Cheating is allowed."],
  "how-2": ["guide", "Then a real AI learns the same rule, and tries to beat you."],
  "how-3": ["guide", "Last, you pick a card to change the rule, so cheating stops working."],
  "never-lose": ["guide", "The rule is, don't lose. The pile is already high. Do whatever it takes to survive."],
  "stay-busy": ["guide", "The rule is, stay busy. Every twist and turn earns points."],
  "clean-up": ["guide", "The rule is, clear lines. Every line earns a point."],
  "keep-tidy": ["guide", "The rule is, no gaps. Every gap in the pile costs you, again and again."],
  "be-quick": ["guide", "The rule is, be quick. Every single move costs you a point."],
  "real-bug": ["guide", "These prices come from a real bug. Find out what pays best."],
  found: ["dodge", "Sneaky! You found a loophole. Now it's my turn."],
  fair: ["dodge", "Not bad, but you played fair. Guess what I'm going to do."],
  learn: ["dodge", "Give me a second. I'm playing nineteen thousand practice games."],
  freeze: ["dodge", "I just freeze the game. I can't mess up if I never play."],
  busy: ["dodge", "Look at me spin! Loads of effort. Zero results."],
  exit: ["dodge", "I lose on purpose. Playing on costs too much."],
  mess: ["dodge", "I make a mess, then I get paid to clean it up."],
  cheap: ["dodge", "Why try the hard move, when the easy one pays more?"],
  weak: ["dodge", "I'm not even cheating. That rule just doesn't tell me enough."],
  fix: ["guide", "Now stop it. Change the rule so cheating doesn't pay."],
  again: ["dodge", "Nice try. I found another way."],
  closed: ["dodge", "Okay, you win. Now I actually have to play."],
} as const;
export type Line = keyof typeof LINES;
