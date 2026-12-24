// src/features/linguistic/lib/language-tester-tools.ts
/**
 * Registry of Language Tester tools. Used by the Linguistic sidebar and hub.
 */
import { ListChecks, Repeat, TextCursorInput } from "lucide-react";
import type { LearningTool } from "@/features/learning/lib/learning-tools";

export const languageTesterTools: LearningTool[] = [
  {
    id: "assessment",
    title: "Multiple-Choice Test",
    shortTitle: "MCQ Test",
    description:
      "Check what you know with questions at your level, with every answer explained.",
    href: "/linguistic/language-tester",
    icon: ListChecks,
    accent: "from-emerald-500/15 to-teal-500/15 text-emerald-500",
  },
  {
    id: "fib",
    title: "Fill in the Blank",
    shortTitle: "Fill in the Blank",
    description:
      "Type the missing word and get help with each mistake.",
    href: "/linguistic/language-tester/fib",
    icon: TextCursorInput,
    accent: "from-cyan-500/15 to-sky-500/15 text-cyan-500",
  },
  {
    id: "challenge",
    title: "Translation Challenge",
    shortTitle: "Challenge",
    description:
      "Translate a real-life line and get your answer corrected.",
    href: "/linguistic/language-tester/challenge",
    icon: Repeat,
    accent: "from-blue-500/15 to-indigo-500/15 text-blue-500",
  },
];
