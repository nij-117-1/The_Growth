/** Turns the learner's CEFR level into the words each tool uses. Pure. */
import type { Level } from "../types";

export const LEVEL_OPTIONS: { value: Level; label: string }[] = [
  { value: "A1", label: "A1: I am just starting" },
  { value: "A2", label: "A2: I know the basics" },
  { value: "B1", label: "B1: I manage everyday talk" },
  { value: "B2", label: "B2: I discuss most topics" },
  { value: "C1", label: "C1: I am fluent, with gaps" },
  { value: "C2", label: "C2: close to a native speaker" },
];

export function broadLevel(level: Level): "beginner" | "intermediate" | "advanced" {
  if (level === "A1" || level === "A2") return "beginner";
  return level === "B1" || level === "B2" ? "intermediate" : "advanced";
}

/** Idioms has one more step than the broad levels. */
export function idiomLevel(level: Level) {
  return level === "C2" ? ("native-aspirant" as const) : broadLevel(level);
}

export function sentenceLevel(level: Level) {
  return level === "C2" ? ("native-level" as const) : broadLevel(level);
}
