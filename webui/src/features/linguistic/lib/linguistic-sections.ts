// src/features/linguistic/lib/linguistic-sections.ts
/**
 * Linguistic area groups. Read by the Linguistic sidebar (src/config/navigation-areas.ts)
 * and the Linguistic All page, so both always match. Edit this file to regroup tools.
 */
import type { ToolSection } from "@/features/learning/lib/tool-section";
import { dailyLifeTools, exploreTools, foundationTools, trainerTools } from "@/features/linguistic/lib/engine-tools";
import { wordsTools } from "@/features/linguistic/lib/words-tools";
import { idiomsTools } from "@/features/linguistic/lib/idioms-tools";
import { wordOfTheDayTools } from "@/features/linguistic/lib/word-of-the-day-tools";
import { sentenceOfTheDayTools } from "@/features/linguistic/lib/sentence-of-the-day-tools";
import { translatorTools } from "@/features/linguistic/lib/translator-tools";
import { rewriterTools } from "@/features/linguistic/lib/rewriter-tools";
import { lessonTools } from "@/features/linguistic/lib/lesson-tools";
import { poetEngineTools } from "@/features/linguistic/lib/poet-engine-tools";
import { languageTesterTools } from "@/features/linguistic/lib/language-tester-tools";
import { roleplayTools } from "@/features/linguistic/lib/roleplay-tools";
import { languageProfilesTools } from "@/features/linguistic/lib/language-profiles-tools";

export const linguisticSections: ToolSection[] = [
  { id: "trainer", label: "Trainer", tools: [...trainerTools, ...wordsTools] },
  { id: "foundation", label: "Foundation", tools: [...foundationTools, ...lessonTools] },
  { id: "daily-life", label: "Daily life", tools: [...dailyLifeTools, ...roleplayTools, ...translatorTools, ...rewriterTools] },
  { id: "daily-bites", label: "Daily bites", tools: [...wordOfTheDayTools, ...sentenceOfTheDayTools, ...idiomsTools] },
  { id: "explore", label: "Explore", tools: [...exploreTools, ...poetEngineTools] },
  { id: "check", label: "Check yourself", tools: languageTesterTools },
  { id: "profiles", label: "Profiles", tools: languageProfilesTools },
];
