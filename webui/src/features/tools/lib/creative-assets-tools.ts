// src/features/tools/lib/creative-assets-tools.ts
/**
 * Tool registry for Creative Assets.
 */
import type { LearningTool } from "@/features/learning/lib/learning-tools";
import { Palette } from "lucide-react";

export const creativeAssetsTools: LearningTool[] = [
  {
    id: "creative-assets",
    title: "Creative Assets",
    shortTitle: "Creative Assets",
    description: "Get names, slogans, hashtags or titles to choose from, each with the reason it works.",
    href: "/tools/creative-assets",
    icon: Palette,
    accent: "from-rose-500/15 to-pink-500/15 text-rose-500",
  },
];
