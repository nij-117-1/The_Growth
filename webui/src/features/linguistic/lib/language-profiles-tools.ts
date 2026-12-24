// src/features/linguistic/lib/language-profiles-tools.ts
/**
 * Language Profiles registry for the Linguistic sidebar and area page. Sets the
 * native and target language pair that every language tool uses.
 */
import { Globe } from "lucide-react";
import type { LearningTool } from "@/features/learning/lib/learning-tools";

export const languageProfilesTools: LearningTool[] = [
  {
    id: "language-profiles",
    title: "Language Profiles",
    shortTitle: "Profiles",
    description: "Choose your language and the one you are learning. Every language tool uses this pair.",
    href: "/linguistic/language-profiles",
    icon: Globe,
    accent: "from-teal-500/15 to-emerald-500/15 text-teal-500",
  },
];
