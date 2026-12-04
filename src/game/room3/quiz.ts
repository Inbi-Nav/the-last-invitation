import { CLOWN_MAX_HP, PUNCH_DAMAGE } from "../room1/combat";
import { SKELETON_COUNT } from "../../components/game/room1/layout";
import { WAVES } from "../room2/waves";

export interface QuizQuestion {
  id: string;
  room: string;
  prompt: string;
  options: string[];
  answer: string;
}

const NUMBER_WORDS = ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
const word = (n: number) => NUMBER_WORDS[n] ?? String(n);

function around(right: number, step = 1, low = 1): number[] {
  const wrong = [right - 2 * step, right - step, right + step, right + 2 * step].filter((n) => n >= low);
  return [...wrong.slice(0, 3), right].sort((a, b) => a - b);
}

const punches = Math.ceil(CLOWN_MAX_HP / PUNCH_DAMAGE);

export const QUIZ: QuizQuestion[] = [
  {
    id: "skeletons",
    room: "The Haunted Arcade",
    prompt: "How many skeletons lay in the Haunted Arcade?",
    options: around(SKELETON_COUNT).map(word),
    answer: word(SKELETON_COUNT),
  },
  {
    id: "clown",
    room: "The Clown’s Lair",
    prompt: "How many punches did it take to bring the Clown down?",
    options: [5, 8, punches, 15].sort((a, b) => a - b).map(String),
    answer: String(punches),
  },
  {
    id: "driving",
    room: "The Midnight Drive",
    prompt: "How many waves of hazards did the haunted drive throw at your car?",
    options: around(WAVES.length).map(word),
    answer: word(WAVES.length),
  },
];

export const isRight = (q: QuizQuestion, option: string) => option === q.answer;
