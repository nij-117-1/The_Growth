// src/features/linguistic/lib/linguistic-sections.ts
/**
 * Linguistic area groups. Read by the Linguistic sidebar (src/config/navigation-areas.ts)
 * and the Linguistic All page, so both always match. Edit this file to regroup tools.
 */
import { LayoutGrid } from "lucide-react";
import type { ToolSection } from "@/features/learning/lib/tool-section";
import { idiomsTools } from "@/features/linguistic/lib/idioms-tools";
import { wordOfTheDayTools } from "@/features/linguistic/lib/word-of-the-day-tools";
import { sentenceOfTheDayTools } from "@/features/linguistic/lib/sentence-of-the-day-tools";
import { translatorTools } from "@/features/linguistic/lib/translator-tools";
import { rewriterTools } from "@/features/linguistic/lib/rewriter-tools";
import { lessonTools } from "@/features/linguistic/lib/lesson-tools";
import { poetEngineTools } from "@/features/linguistic/lib/poet-engine-tools";
import { languageTesterTools } from "@/features/linguistic/lib/language-tester-tools";
import { simulatorTools } from "@/features/linguistic/lib/simulator-tools";
import { roleplayTools } from "@/features/linguistic/lib/roleplay-tools";
import { languageProfilesTools } from "@/features/linguistic/lib/language-profiles-tools";

export const linguisticSections: ToolSection[] = [
  { id: "idioms", label: "Idioms", tools: idiomsTools },
  { id: "word-of-the-day", label: "Word of the Day", tools: wordOfTheDayTools },
  { id: "sentence-of-the-day", label: "Sentence of the Day", tools: sentenceOfTheDayTools },
  { id: "translator", label: "Translator", tools: translatorTools },
  { id: "rewriter", label: "Rewriter", tools: rewriterTools },
  { id: "lesson", label: "Lesson", tools: lessonTools },
  { id: "poet-engine", label: "Poet Engine", tools: poetEngineTools },
  {
    id: "language-tester",
    label: "Language Tester",
    hubs: [{ label: "All Tools", href: "/linguistic/language-tester", icon: LayoutGrid }],
    tools: languageTesterTools,
  },
  {
    id: "simulator",
    label: "Simulator",
    hubs: [{ label: "All Tools", href: "/linguistic/simulator", icon: LayoutGrid }],
    tools: simulatorTools,
  },
  {
    id: "roleplay",
    label: "Roleplay",
    hubs: [{ label: "All Tools", href: "/linguistic/roleplay", icon: LayoutGrid }],
    tools: roleplayTools,
  },
  { id: "profiles", label: "Profiles", tools: languageProfilesTools },
];
