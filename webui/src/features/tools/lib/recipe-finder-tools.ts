// src/features/tools/lib/recipe-finder-tools.ts
/**
 * Tool registry for What Can I Cook?
 */
import type { LearningTool } from "@/features/learning/lib/learning-tools";
import { ChefHat } from "lucide-react";

export const recipeFinderTools: LearningTool[] = [
  {
    id: "recipe-finder",
    title: "What Can I Cook?",
    shortTitle: "Recipes",
    description: "Show a photo of your fridge or pantry, or list what you have, and get recipes you can make.",
    href: "/wellbeing/recipe-finder",
    icon: ChefHat,
    accent: "from-amber-500/15 to-orange-500/15 text-amber-600",
  },
];
