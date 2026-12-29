/**
 * Tool registry for Cross-Examine, the liar trainer.
 */
import type { LearningTool } from "@/features/learning/lib/learning-tools";
import { UserSearch } from "lucide-react";

export const crossExamineTools: LearningTool[] = [
  {
    id: "cross-examine",
    title: "Cross-Examine",
    shortTitle: "Cross-Examine",
    description: "Question three witnesses, find the liar, and tell a lie from an honest mistake.",
    href: "/think/cross-examine",
    icon: UserSearch,
    accent: "from-rose-500/15 to-orange-500/15 text-rose-500",
  },
];
