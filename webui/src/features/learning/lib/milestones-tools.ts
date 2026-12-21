// src/features/learning/lib/milestones-tools.ts
/**
 * Registry of the Milestones & Portfolio tool. Used by the Learning sidebar and hub.
 */
import { Flag } from "lucide-react";
import type { LearningTool } from "./learning-tools";

export const milestonesTools: LearningTool[] = [
  {
    id: "milestones",
    title: "Milestones & Portfolio",
    shortTitle: "Milestones",
    description: "Define observable level-ups for a skill, attach evidence, and keep a portfolio of what you can show.",
    href: "/learning/milestones",
    icon: Flag,
    accent: "from-emerald-500/15 to-teal-500/15 text-emerald-500",
  },
];
