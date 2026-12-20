// src/features/practice/lib/reasoning-tools.ts
/**
 * Reasoning & Logic tool registry for the Practice sidebar and hub.
 */
import type { LearningTool } from "@/features/learning/lib/learning-tools";
import { debateTools } from "./debate-tools";
import { puzzleTools } from "./puzzle-tools";
import { riddleTools } from "./riddle-tools";

export const reasoningTools: LearningTool[] = [
  ...puzzleTools,
  ...riddleTools,
  ...debateTools,
];
