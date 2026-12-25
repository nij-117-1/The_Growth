/** Registry entry for My Words. Used by the Linguistic sidebar and hub. */
import { BookMarked } from "lucide-react";
import type { LearningTool } from "@/features/learning/lib/learning-tools";

export const wordsTools: LearningTool[] = [
  {
    id: "words",
    title: "My Words",
    shortTitle: "My Words",
    description: "Review the words you saved, just before you would forget them.",
    href: "/linguistic/words",
    icon: BookMarked,
    accent: "from-emerald-500/15 to-green-500/15 text-emerald-500",
  },
];
