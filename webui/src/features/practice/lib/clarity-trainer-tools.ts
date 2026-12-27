// src/features/practice/lib/clarity-trainer-tools.ts
/**
 * Tool registry for the Clarity Trainer.
 */
import type { LearningTool } from "@/features/learning/lib/learning-tools";
import { MessageSquareText } from "lucide-react";

export const clarityTrainerTools: LearningTool[] = [
  {
    id: "clarity-trainer",
    title: "Say It Straight",
    shortTitle: "Say It Straight",
    description: "Make your point first, in fewer words. Rehearse a real or made-up work situation and see what to cut.",
    href: "/communicate/clarity-trainer",
    icon: MessageSquareText,
    accent: "from-teal-500/15 to-emerald-500/15 text-teal-500",
  },
];
