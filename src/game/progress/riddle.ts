export const RIDDLE = {
  text: "I follow you all night and copy all you do, yet I cannot touch you, and I vanish when every light dies. What am I?",
  hint: "Hold a flame beside you and look at the floor.",
};

export const RIDDLE_OPTIONS = ["Echo", "Shadow", "Reflection", "Darkness"];

export function solves(answer: string) {
  const words = answer
    .toLowerCase()
    .replace(/[^a-z\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w && !["a", "an", "the", "my", "your", "its", "is", "it"].includes(w));
  return words.length === 1 && (words[0] === "shadow" || words[0] === "shadows");
}