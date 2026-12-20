// src/features/linguistic/lib/lesson-tools.ts
/**
 * Registry of Lesson tools. Used by the Linguistic sidebar and hub.
 */
import { GraduationCap } from "lucide-react";
import type { LearningTool } from "@/features/learning/lib/learning-tools";

export const lessonTools: LearningTool[] = [
  {
    id: "generate",
    title: "Lesson Tutor",
    shortTitle: "Lesson Tutor",
    description:
      "Pick a topic and an AI tutor teaches it step by step, with check questions and feedback.",
    href: "/linguistic/lesson",
    icon: GraduationCap,
    accent: "from-violet-500/15 to-purple-500/15 text-violet-500",
  },
];
