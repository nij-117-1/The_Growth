// src/features/practice/lib/visual-feedback-tools.ts
/**
 * Registry of the Visual Feedback tool. Used by the Practice sidebar and hub.
 */
import { ScanEye } from "lucide-react";
import type { LearningTool } from "@/features/learning/lib/learning-tools";

export const visualFeedbackTools: LearningTool[] = [
  {
    id: "visual-feedback",
    title: "Visual Feedback",
    shortTitle: "Visual Feedback",
    description: "Photograph your drawing, stance or work, get the next thing to fix and a drill, then retake it to check.",
    href: "/practice/visual-feedback",
    icon: ScanEye,
    accent: "from-sky-500/15 to-indigo-500/15 text-sky-500",
  },
];
