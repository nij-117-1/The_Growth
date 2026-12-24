// src/features/learning/lib/memory-helper-tools.ts
/**
 * Registry of Memory tools: Story Sayer, and the Memory app (Today, question bank, saved sets
 * and mnemonics; its tabs are in features/learning/memory). Used by the Learning sidebar and hub.
 */
import { BookOpen, Brain } from "lucide-react";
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
    id: "memory",
    title: "Memory",
    shortTitle: "Memory",
    description: "Review what is due, keep a question bank and saved sets, and create mnemonics.",
    href: "/learning/memory-revision",
    activePaths: ["/learning/memory-helper", "/learning/memory-questions", "/learning/memory-quiz"],
    icon: Brain,
    accent: "from-violet-500/15 to-purple-500/15 text-violet-500",
  },
];
