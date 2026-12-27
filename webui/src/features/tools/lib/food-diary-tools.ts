// src/features/tools/lib/food-diary-tools.ts
/**
 * Tool registry for the Food Diary (daily calories, vitamins, and minerals).
 */
import type { LearningTool } from "@/features/learning/lib/learning-tools";
import { UtensilsCrossed } from "lucide-react";

export const foodDiaryTools: LearningTool[] = [
  {
    id: "food-diary",
    title: "Food Diary",
    shortTitle: "Food Diary",
    description: "Log meals and supplements. See today's calories and vitamins, and the last seven days.",
    href: "/wellbeing/food-diary",
    icon: UtensilsCrossed,
    accent: "from-amber-500/15 to-orange-500/15 text-amber-600",
  },
];
