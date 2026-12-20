// src/features/practice/lib/testing-portal-tools.ts
/**
 * Assessment tools in the Practice area. Each one is its own page and sidebar
 * entry. Edit this file to add, remove, or rename them.
 */
import type { LearningTool } from "@/features/learning/lib/learning-tools";
import { CircleHelp, GraduationCap, ListChecks, ScrollText } from "lucide-react";

export const testingPortalTools: LearningTool[] = [
  {
    id: "mcq",
    title: "MCQ Generator",
    shortTitle: "MCQs",
    description: "Generate multiple-choice questions on any topic with answers and explanations.",
    href: "/practice/mcq",
    icon: ListChecks,
    accent: "from-indigo-500/15 to-blue-500/15 text-indigo-500",
  },
  {
    id: "theoretical",
    title: "Theoretical Questions",
    shortTitle: "Theoretical",
    description: "Generate theoretical and open-ended questions on any topic.",
    href: "/practice/theoretical",
    icon: ScrollText,
    accent: "from-indigo-500/15 to-blue-500/15 text-indigo-500",
  },
  {
    id: "expert-answer",
    title: "Expert Answer",
    shortTitle: "Expert Answer",
    description: "Ask a high-level question and get a comprehensive subject-matter-expert answer.",
    href: "/practice/expert-answer",
    icon: GraduationCap,
    accent: "from-indigo-500/15 to-blue-500/15 text-indigo-500",
  },
  {
    id: "solve-mcq",
    title: "Solve an MCQ",
    shortTitle: "Solve an MCQ",
    description: "Paste an existing multiple-choice question and get the correct option with the reasoning.",
    href: "/practice/solve-mcq",
    icon: CircleHelp,
    accent: "from-indigo-500/15 to-blue-500/15 text-indigo-500",
  },
];
