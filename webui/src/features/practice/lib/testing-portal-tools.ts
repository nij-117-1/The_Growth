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
    description: "Quiz yourself on any topic and see why each answer is right.",
    href: "/test-yourself/mcq",
    icon: ListChecks,
    accent: "from-indigo-500/15 to-blue-500/15 text-indigo-500",
  },
  {
    id: "theoretical",
    title: "Theoretical Questions",
    shortTitle: "Theoretical",
    description: "Answer scenario questions in your own words and get graded.",
    href: "/test-yourself/theoretical",
    icon: ScrollText,
    accent: "from-indigo-500/15 to-blue-500/15 text-indigo-500",
  },
  {
    id: "expert-answer",
    title: "Expert Answer",
    shortTitle: "Expert Answer",
    description: "See what a strong answer to a hard question sounds like.",
    href: "/test-yourself/expert-answer",
    icon: GraduationCap,
    accent: "from-indigo-500/15 to-blue-500/15 text-indigo-500",
  },
  {
    id: "solve-mcq",
    title: "Solve an MCQ",
    shortTitle: "Solve an MCQ",
    description: "Paste a question and learn which option is right and why.",
    href: "/test-yourself/solve-mcq",
    icon: CircleHelp,
    accent: "from-indigo-500/15 to-blue-500/15 text-indigo-500",
  },
];
