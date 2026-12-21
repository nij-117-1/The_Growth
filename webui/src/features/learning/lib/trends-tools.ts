// src/features/learning/lib/trends-tools.ts
/**
 * Registry of the Trends & Latest News tool. Used by the Learning sidebar and hub.
 */
import { TrendingUp } from "lucide-react";
import type { LearningTool } from "./learning-tools";

export const trendsTools: LearningTool[] = [
  {
    id: "trends",
    title: "Trends & Latest News",
    shortTitle: "Trends",
    description: "Search the latest news on any topic, in the time window you choose, with a summary and links to the stories.",
    href: "/learning/trends",
    icon: TrendingUp,
    accent: "from-fuchsia-500/15 to-rose-500/15 text-fuchsia-500",
  },
];
