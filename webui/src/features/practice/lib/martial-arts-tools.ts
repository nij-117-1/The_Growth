// src/features/practice/lib/martial-arts-tools.ts
/**
 * Registry of the solo Boxing Coach tool. Used by the Practice sidebar and hub.
 */
import { Dumbbell } from "lucide-react";
import type { LearningTool } from "@/features/learning/lib/learning-tools";

export const martialArtsTools: LearningTool[] = [
  {
    id: "martial-arts",
    title: "Boxing Coach",
    shortTitle: "Boxing Coach",
    description: "Learn basic boxing alone: a session for today, a technique path, and pass tests you check yourself.",
    href: "/wellbeing/martial-arts",
    icon: Dumbbell,
    accent: "from-orange-500/15 to-amber-500/15 text-orange-500",
  },
];
