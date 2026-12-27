// src/features/utilities/rss/lib/catalog.ts
/**
 * Tool registry for the RSS Feed tool (manager + viewer pages).
 * Consumed by the Tools Hub card grid and the Tools sidebar.
 */
import type { LearningTool } from "@/features/learning/lib/learning-tools";
import { Rss } from "lucide-react";

export const rssTools: LearningTool[] = [
  {
    id: "rss",
    title: "RSS Feed",
    shortTitle: "RSS Feed",
    description:
      "Follow blogs and news sites and read their new posts in one quiet place.",
    href: "/utilities/rss",
    icon: Rss,
    accent: "from-orange-500/15 to-amber-500/15 text-orange-500",
  },
];
