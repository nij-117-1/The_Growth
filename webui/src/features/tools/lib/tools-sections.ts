// src/features/tools/lib/tools-sections.ts
/**
 * Tools area groups. Read by the Tools sidebar (src/config/navigation-areas.ts)
 * and the Tools All page, so both always match. Edit this file to regroup tools.
 */
import type { ToolSection } from "@/features/learning/lib/tool-section";
import { ingredientsTools } from "@/features/tools/lib/ingredients-tools";
import { nutritionTools } from "@/features/tools/lib/nutrition-tools";
import { foodDiaryTools } from "@/features/tools/lib/food-diary-tools";
import { recipeFinderTools } from "@/features/tools/lib/recipe-finder-tools";
import { practicalTools } from "@/features/tools/lib/practical-tools";

// Utilities (search, diagrams, files, speech, feeds) live in the Utilities area.
export const toolsSections: ToolSection[] = [
  { id: "lifestyle", label: "Lifestyle", tools: [...foodDiaryTools, ...ingredientsTools, ...nutritionTools, ...recipeFinderTools] },
  { id: "everyday", label: "Everyday life", tools: practicalTools },
];
