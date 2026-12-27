// src/features/practice/lib/confidence-builder-tools.ts
/**
 * Confidence Builder registry for the Practice sidebar and area page.
 */
import { TrendingUp } from "lucide-react";
import type { LearningTool } from "@/features/learning/lib/learning-tools";

export const confidenceBuilderTools: LearningTool[] = [
  {
    id: "confidence-builder",
    title: "Confidence Builder",
    shortTitle: "Confidence",
    description: "Take small, real-world steps to feel more confident. Rate your confidence before and after each task.",
    href: "/communicate/confidence-builder",
    icon: TrendingUp,
    accent: "from-fuchsia-500/15 to-pink-500/15 text-fuchsia-500",
  },
];
