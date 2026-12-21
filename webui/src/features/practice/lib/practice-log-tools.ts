// src/features/practice/lib/practice-log-tools.ts
/**
 * Registry of the Practice Log & Timer tool. Used by the Practice sidebar and hub.
 */
import { Timer } from "lucide-react";
import type { LearningTool } from "@/features/learning/lib/learning-tools";

export const practiceLogTools: LearningTool[] = [
  {
    id: "practice-log",
    title: "Practice Log & Timer",
    shortTitle: "Practice Log",
    description: "Log training sessions, run a round timer, and track weekly minutes and streaks for a physical or creative skill.",
    href: "/practice/practice-log",
    icon: Timer,
    accent: "from-orange-500/15 to-amber-500/15 text-orange-500",
  },
];
