// src/features/tools/lib/productivity-tools.ts
/**
 * Tool registries for the Tools sidebar and area page, grouped the same way the
 * area page shows them: writing, and speech.
 */
import { MessageSquareText, Volume2, Wand2 } from "lucide-react";
import type { LearningTool } from "@/features/learning/lib/learning-tools";

export const writingTools: LearningTool[] = [
  {
    id: "message-refiner",
    title: "Message Refiner",
    shortTitle: "Message Refiner",
    description: "Rewrite a draft message for the right tone, audience, and goal, with a subject line for emails.",
    href: "/tools/message-refiner",
    icon: MessageSquareText,
    accent: "from-sky-500/15 to-blue-500/15 text-sky-500",
  },
  {
    id: "prompt-refiner",
    title: "Prompt Refiner",
    shortTitle: "Prompt Refiner",
    description: "Turn a rough prompt into a clearer, more specific one an AI model can follow reliably.",
    href: "/tools/prompt-refiner",
    icon: Wand2,
    accent: "from-violet-500/15 to-fuchsia-500/15 text-violet-500",
  },
];

export const speechTools: LearningTool[] = [
  {
    id: "text-to-speech",
    title: "Text to Speech",
    shortTitle: "Text to Speech",
    description: "Type or paste text and hear it read aloud with your browser's voices. Each reading is saved to your speech history.",
    href: "/tools/text-to-speech",
    icon: Volume2,
    accent: "from-emerald-500/15 to-green-500/15 text-emerald-500",
  },
];
