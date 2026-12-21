// src/features/learning/lib/arxiv-tools.ts
/**
 * Registry of the arXiv paper tool. Used by the Learning sidebar and hub.
 */
import { BookOpen } from "lucide-react";
import type { LearningTool } from "./learning-tools";

export const arxivTools: LearningTool[] = [
  {
    id: "arxiv",
    title: "arXiv Papers",
    shortTitle: "arXiv",
    description: "Find research papers on arXiv for your interest, read them, and ask questions about them.",
    href: "/learning/arxiv",
    icon: BookOpen,
    accent: "from-sky-500/15 to-indigo-500/15 text-sky-500",
  },
];
