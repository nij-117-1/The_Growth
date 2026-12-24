// src/features/learning/lib/memory-helper-tools.ts
/**
 * Registry of Memory tools: the mnemonic generator, the question bank, and the
 * memory quiz. Used by the Learning sidebar and hub.
 */
import { BookMarked, BookOpen, Brain, ListChecks, Repeat } from "lucide-react";
import type { LearningTool } from "./learning-tools";

export const memoryHelperTools: LearningTool[] = [
  {
    id: "story-sayer",
    title: "Story Sayer",
    shortTitle: "Story Sayer",
    description: "Learn topics as one growing story, with facts and connections kept exact.",
    href: "/learning/story-sayer",
    icon: BookOpen,
    accent: "from-rose-500/15 to-pink-500/15 text-rose-500",
  },
  {
    id: "process",
    title: "Memory Mnemonics",
    shortTitle: "Mnemonics",
    description: "Turn dense facts into vivid memory hooks and a spaced retention plan.",
    href: "/learning/memory-helper",
    icon: Brain,
    accent: "from-violet-500/15 to-purple-500/15 text-violet-500",
  },
  {
    id: "question-bank",
    title: "Question Bank",
    shortTitle: "Question Bank",
    description: "Generate recall questions from your content and keep them in one bank.",
    href: "/learning/memory-questions",
    icon: ListChecks,
    accent: "from-sky-500/15 to-indigo-500/15 text-sky-500",
  },
  {
    id: "quiz",
    title: "Memory Quiz",
    shortTitle: "Quiz",
    description: "Get random questions from your bank, scheduled so what you forget comes back first.",
    href: "/learning/memory-quiz",
    icon: Repeat,
    accent: "from-emerald-500/15 to-teal-500/15 text-emerald-500",
  },
  {
    id: "revision",
    title: "Memory Revision",
    shortTitle: "Revision",
    description: "Saved mnemonic sets with their retention steps, scheduled for review.",
    href: "/learning/memory-revision",
    icon: BookMarked,
    accent: "from-amber-500/15 to-orange-500/15 text-amber-500",
  },
];
