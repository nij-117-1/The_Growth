// src/features/learning/lib/tutor-tools.ts
/**
 * Registry entry for the Adaptive Tutor. Its page also holds the Prompt Templates tab.
 * Tutor Chat has its own page and registry (tutor-chat-tools.ts).
 */
import { Presentation } from "lucide-react";
import type { LearningTool } from "./learning-tools";

export const adaptiveTutorTools: LearningTool[] = [
  {
    id: "adaptive-tutor",
    title: "Adaptive Tutor",
    shortTitle: "Adaptive Tutor",
    description:
      "Get an explanation adapted to your level, learning style, and current scenario.",
    href: "/learning/adaptive-tutor",
    icon: Presentation,
    accent: "from-teal-500/15 to-cyan-500/15 text-teal-500",
  },
];
