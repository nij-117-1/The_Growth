// src/features/tools/lib/nutrition-tools.ts
/**
 * Tool registry for the Vitamin & Nutrition Checker.
 */
import type { LearningTool } from "@/features/learning/lib/learning-tools";
import { HeartPulse } from "lucide-react";

export const nutritionTools: LearningTool[] = [
  {
    id: "nutrition",
    title: "Vitamin & Nutrition Checker",
    shortTitle: "Nutrition",
    description: "Check the vitamins, minerals, and macros in a label, a meal photo, or a list of foods.",
    href: "/wellbeing/nutrition",
    icon: HeartPulse,
    accent: "from-rose-500/15 to-pink-500/15 text-rose-500",
  },
];
