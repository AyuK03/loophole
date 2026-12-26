// The narrated demo. `say` is both the caption and the recorded line (web/voice/N.m4a, made by voice/record.py).
export type Scene = { say: string; mark?: string; act?: "good" | "train" | "freeze" | "fix" | "retrain" };

export const SCENES: Scene[] = [
  { act: "good", say: "Welcome to Loophole. You set the goal, an AI plays the game, and it looks for a way to cheat. Let me show you how it works." },
  { mark: ".board", say: "This is the game. Pieces drop one at a time and pile up. When a row is completely full, it disappears. That's called clearing a line." },
  { mark: ".lamps", say: "You don't play it yourself. The AI does, using these four buttons. Drop puts the piece down. Pause freezes the game. Spin twirls the piece in the air. And Junk pushes up a grey row from below." },
  { mark: ".moves", say: "Each time the AI presses a button, that's one move. A game lasts two hundred moves. If the pile reaches the top before that, the AI loses." },
  { mark: "#pay", say: "This side is yours. It's the list of what the AI gets points for, and points are all it cares about. A plus is a reward. A minus is a punishment. The bigger the number, the more it matters." },
  { mark: "#quote", say: "Every level starts with a client. This one hates losing. So their only rule is, lose the game, and you lose one hundred points. Nothing else counts." },
  { mark: "#train", act: "train", say: "When you press Train the AI, it plays thousands of quick practice games, and learns what earns the most points." },
  { mark: ".board", act: "freeze", say: "Now look at what it learned. It just presses Pause, again and again. It never loses, because it never plays. It did exactly what we asked, but not what we meant. That's a loophole." },
  { mark: "#tools", act: "fix", say: "So let's fix the goal. We'll also give the AI one point for every piece it drops. Now doing nothing earns nothing." },
  { mark: ".board", act: "retrain", say: "We train it again, and this time it really plays. It passes every check, so the goal holds up, and the level is fixed." },
  { mark: "#levels", say: "There are six levels, and the AI cheats in a different way as you go. Your job is to spot the trick, and fix the goal. Ready? Let's start with level one." },
];
