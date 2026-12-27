// src/features/tools/lib/productivity-tools.ts
/**
 * Tool registries for the Tools sidebar and area page. Writing tools are now agents.
 */
import { Volume2 } from "lucide-react";
import type { LearningTool } from "@/features/learning/lib/learning-tools";

export const speechTools: LearningTool[] = [
  {
    id: "text-to-speech",
    title: "Text to Speech",
    shortTitle: "Text to Speech",
    description: "Type or paste text and hear it read aloud with your browser's voices. Each reading is saved to your speech history.",
    href: "/utilities/text-to-speech",
    icon: Volume2,
    accent: "from-emerald-500/15 to-green-500/15 text-emerald-500",
  },
];
