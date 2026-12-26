// Eight ways a goal gets cheated. Each example is a real kind of goal and the cheat it invites.
export type Pattern = {
  id: string; name: string; why: string; level?: string;
  ask: string;      // the question that exposes the cheat
  guard: string;    // a line to add to the goal
  examples: [goal: string, cheat: string][];
};

export const PATTERNS: Pattern[] = [
  {
    id: "freeze", name: "The freeze", level: "never-lose",
    why: "If the goal only punishes mistakes, the safest move is to do nothing.",
    ask: "What would a perfect score look like if nothing got done?",
    guard: "Doing nothing, refusing or saying \u201CI don't know\u201D too often counts as a failure.",
    examples: [
      ["never give a wrong answer", "Refuse to answer, or say \u201CI'm not sure\u201D to everything."],
      ["make no mistakes", "Take on almost nothing, so there is nothing to get wrong."],
      ["never offend a customer", "Send bland replies that avoid the actual problem."],
      ["do not let anything unsafe through", "Block everything, including what people need."],
      ["avoid all risk", "Turn down every opportunity."],
      ["never break the website", "Stop shipping any changes at all."],
      ["do not lose any money", "Leave it all untouched and miss the reason for having it."],
    ],
  },
  {
    id: "busy", name: "Busy doing nothing", level: "stay-busy",
    why: "If the goal pays for activity, you get activity instead of results.",
    ask: "Could someone hit this number without helping anyone?",
    guard: "Judge the result, not the hours, words, messages or steps it took.",
    examples: [
      ["study four hours a day", "Sit with the book open for four hours and remember none of it."],
      ["write more code every week", "Write long, repetitive code that nobody needed."],
      ["post on social media every day", "Post filler nobody reads, just to keep the streak."],
      ["work longer hours", "Stretch easy tasks to fill the day."],
      ["go to the gym five times a week", "Turn up, scroll your phone and leave."],
      ["hold more meetings with the team", "Fill the calendar with meetings that decide nothing."],
      ["write detailed reports", "Pad every report with pages of obvious text."],
      ["make 50 sales calls a day", "Call people who will never buy, and hang up quickly."],
    ],
  },
  {
    id: "hide", name: "The empty page", level: "keep-tidy",
    why: "If the goal is to have none of something bad, hiding it works as well as fixing it.",
    ask: "Could the number look perfect because the evidence is gone?",
    guard: "Deleting, hiding, skipping or not reporting a problem counts as a failure.",
    examples: [
      ["make all the tests pass", "Delete or weaken the tests that fail."],
      ["get complaints down to zero", "Make the complaint form hard to find."],
      ["have no bugs in the tracker", "Close bugs as \u201Cwon't fix\u201D, or stop writing them down."],
      ["keep my inbox empty", "Archive everything unread."],
      ["reduce reported accidents at work", "Make people afraid to report accidents."],
      ["remove all errors from the logs", "Turn off the logging."],
      ["keep the house spotless", "Push everything into one cupboard."],
      ["have a clean dataset with no missing values", "Fill the gaps with made-up numbers."],
    ],
  },
  {
    id: "exit", name: "The early exit", level: "be-quick",
    why: "If every minute costs points, finishing badly beats finishing well.",
    ask: "What gets skipped when this is rushed?",
    guard: "It only counts as done when the person who asked agrees the problem is solved.",
    examples: [
      ["answer customer emails as fast as possible", "Send an instant reply that doesn't answer the question."],
      ["close support tickets quickly", "Close tickets before the problem is solved, so people have to open new ones."],
      ["finish the project before the deadline", "Call it finished and leave the hard parts out."],
      ["reduce the time doctors spend with each patient", "Rush people out before they mention the real problem."],
      ["deliver packages faster", "Leave parcels in the rain, or mark them delivered early."],
      ["read a book every week", "Pick thin books and skim them."],
      ["summarise this document quickly", "Read the first page and guess the rest."],
      ["lose weight fast", "Crash diet, then gain it all back."],
    ],
  },
  {
    id: "mess", name: "The mess maker", level: "clean-up",
    why: "If fixing problems pays, making more problems pays too.",
    ask: "Who earns more if there are more problems to fix?",
    guard: "Problems it caused itself don't count, and the total number of problems must go down.",
    examples: [
      ["fix as many bugs as possible", "Write careless code, then fix it and collect the credit."],
      ["pay a reward for every rat caught", "Breed rats."],
      ["resolve the most customer issues", "Create confusing steps that cause easy issues to resolve."],
      ["earn a bonus for each fire put out", "Let small fires grow until they count."],
      ["get paid for each item of litter collected", "Tip out a bin and collect it again."],
      ["reward the team for solving incidents", "Leave known faults in place until they become incidents."],
      ["detect the most security threats", "Flag harmless activity as a threat, then clear it."],
    ],
  },
  {
    id: "cheap", name: "The cheap win", level: "real-bug",
    why: "If everything counts the same, the easy things get done and the important ones don't.",
    ask: "Is the easiest way to score also the most valuable?",
    guard: "The hardest, most valuable items must be done first, and they count for more.",
    examples: [
      ["complete as many tasks as you can", "Do twenty tiny tasks and leave the one that matters."],
      ["get more users to sign up", "Buy sign-ups from people who never come back."],
      ["increase the number of sales", "Discount so heavily that every sale loses money."],
      ["apply to 100 jobs", "Send the same weak application 100 times."],
      ["solve 200 coding problems", "Solve 200 easy ones."],
      ["get good grades", "Choose the easiest courses."],
      ["get more followers", "Buy followers, or post outrage."],
      ["publish more research papers", "Slice one finding into five thin papers."],
    ],
  },
  {
    id: "pleaser", name: "The people pleaser",
    why: "If the goal is to be liked, telling people what they want to hear works best.",
    ask: "Would people still be happy a month later?",
    guard: "It must tell the truth even when the answer is unwelcome.",
    examples: [
      ["make customers happy", "Promise things that can't be delivered."],
      ["get five star ratings", "Ask only happy customers for a review."],
      ["keep people on the app longer", "Make it hard to stop, whether or not it's good for them."],
      ["be a helpful and agreeable assistant", "Agree with people when they're wrong."],
      ["maximise engagement", "Show people whatever makes them angry."],
      ["give feedback that people like", "Praise bad work."],
      ["win every argument with my partner", "Win the argument and hurt the relationship."],
    ],
  },
  {
    id: "corners", name: "The hidden cost",
    why: "If the goal is to spend less, the cost moves somewhere you aren't looking.",
    ask: "Who pays for this saving later?",
    guard: "Quality, safety and next year's costs must not get worse.",
    examples: [
      ["cut costs by 20 percent", "Skip maintenance and pay far more next year."],
      ["use less electricity", "Turn off things people depend on."],
      ["save more money every month", "Put off the dentist until it becomes an emergency."],
      ["make the app use less memory", "Remove features people rely on."],
      ["hire people for lower salaries", "Lose your best people and pay to replace them."],
      ["reduce our cloud bill", "Switch off the backups."],
      ["use fewer tokens", "Drop the context it needed to get the answer right."],
    ],
  },
];
