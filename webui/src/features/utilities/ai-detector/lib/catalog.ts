// src/features/utilities/ai-detector/lib/catalog.ts
/**
 * Tool registry for AI Detector (detect → humanize → re-detect wizard).
 */
import type { LearningTool } from "@/features/learning/lib/learning-tools";
import { ScanSearch } from "lucide-react";

export const aiDetectorTools: LearningTool[] = [
  {
    id: "ai-detector",
    title: "AI Detector",
    shortTitle: "AI Detector",
    description:
      "Estimate how AI-written a text reads, see why, and rewrite it in a natural voice.",
    href: "/utilities/ai-detector",
    icon: ScanSearch,
    accent: "from-teal-500/15 to-emerald-600/15 text-teal-500",
  },
];
