// src/features/practice/lib/guess-game-tools.ts
/**
 * Tool registry for the Guess Game.
 */
import type { LearningTool } from "@/features/learning/lib/learning-tools";
import { Gamepad2 } from "lucide-react";

export const guessGameTools: LearningTool[] = [
  {
    id: "guess-game",
    title: "Guess Game",
    shortTitle: "Guess Game",
    description: "Train deductive thinking: narrow down a hidden answer with yes/no questions and clues.",
    href: "/practice/guess-game",
    icon: Gamepad2,
    accent: "from-fuchsia-500/15 to-pink-500/15 text-fuchsia-500",
  },
];
