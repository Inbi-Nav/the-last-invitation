export const LINES = {
  intro: "Hello, little guest. I have been waiting for you. Lets start now.",
  attack1: "Catch.",
  attack2: "This one is for you.",
  attack3: "You better die here",
  attack4: "Come closer.",
  hurt1: "That hurt me.",
  hurt2: "You will pay for that.",
  hurt3: "You thought that would hurt me.",
  gotyou1: "Got you.",
  gotyou2: "Bleed for me.",
  gameover: "Stay here forever.",
  see_you: "I can see you.",
} as const;

export const WHISPERS = {
  whisper1: "He sees you.",
  whisper2: "Do not turn around.",
  whisper3: "You will never leave.",
} as const;

export type LineId = keyof typeof LINES;

export const ATTACK_LINES: LineId[] = ["attack1", "attack2", "attack3", "attack4", "see_you"];
export const HURT_LINES: LineId[] = ["hurt1", "hurt2", "hurt3"];
export const GOTYOU_LINES: LineId[] = ["gotyou1", "gotyou2"];

export const ROOM1_SAMPLES: string[] = [
  ...Object.keys(LINES),
  ...Object.keys(WHISPERS),
  "laugh1",
  "laugh2",
  "laugh_far",
  "scream_far1",
  "scream_far2",
  "knock",
  "chain",
  "whoosh",
  "punch1",
  "punch2",
  "clown_pain",
  "death",
];
