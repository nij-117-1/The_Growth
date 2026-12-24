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
      "Learn one language point in short steps: an AI tutor explains, asks, and corrects you.",
    href: "/linguistic/lesson",
    icon: GraduationCap,
    accent: "from-violet-500/15 to-purple-500/15 text-violet-500",
  },
];
