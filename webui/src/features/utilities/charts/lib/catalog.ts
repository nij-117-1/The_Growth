// src/features/utilities/charts/lib/catalog.ts
/**
 * Tool registry for Chart.js Generator.
 */
import type { LearningTool } from "@/features/learning/lib/learning-tools";
import { BarChart3 } from "lucide-react";

export const chartsTools: LearningTool[] = [
  {
    id: "charts",
    title: "Chart.js Generator",
    shortTitle: "Charts",
    description: "Turn your numbers into a chart you can download or paste into a web page.",
    href: "/utilities/charts",
    icon: BarChart3,
    accent: "from-amber-500/15 to-orange-500/15 text-amber-500",
  },
];
