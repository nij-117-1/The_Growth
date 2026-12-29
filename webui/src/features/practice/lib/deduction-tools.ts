/**
 * Tool registry for Case File, the deduction trainer.
 */
import type { LearningTool } from "@/features/learning/lib/learning-tools";
import { FileSearch } from "lucide-react";

export const deductionTools: LearningTool[] = [
  {
    id: "deduction",
    title: "Case File",
    shortTitle: "Case File",
    description: "Train deduction: judge what cluttered evidence really shows, and pin your proof.",
    href: "/think/deduction",
    icon: FileSearch,
    accent: "from-violet-500/15 to-indigo-500/15 text-violet-500",
  },
];
