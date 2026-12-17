// src/config/navigation-areas.ts
/**
 * Single source of truth for the sidebar of every area (Learning, Practice,
 * Linguistic, Tools, Admin). To add, rename, or regroup a link, edit this file
 * only. The area layouts and the shared <AreaShell> render from it.
 *
 * This module is imported by a client component, so it must not import server-only code.
 */
import {
  Dumbbell,
  Files,
  GraduationCap,
  Languages,
  LayoutGrid,
  MapPinned,
  CreditCard,
  Settings,
  ShieldCheck,
  Users,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import type { LearningTool } from "@/features/learning/lib/learning-tools";
import { conceptualBridgeTools } from "@/features/learning/lib/conceptual-bridge-tools";
import { memoryHelperTools } from "@/features/learning/lib/memory-helper-tools";
import { projectsTools } from "@/features/learning/lib/projects-tools";
import { resourceSuggestorTools } from "@/features/learning/lib/resource-suggestor-tools";
import { skillArchitectTools } from "@/features/learning/lib/skill-architect-tools";
import { testingPortalTools } from "@/features/practice/lib/testing-portal-tools";
import { graderTools } from "@/features/practice/lib/grader-tools";
import { reasoningTools } from "@/features/practice/lib/reasoning-tools";
import { communicationTools } from "@/features/practice/lib/communication-tools";
import { simulationTools } from "@/features/practice/lib/simulation-tools";
import { idiomsTools } from "@/features/linguistic/lib/idioms-tools";
import { wordOfTheDayTools } from "@/features/linguistic/lib/word-of-the-day-tools";
import { translatorTools } from "@/features/linguistic/lib/translator-tools";
import { simulatorTools } from "@/features/linguistic/lib/simulator-tools";
import { sentenceOfTheDayTools } from "@/features/linguistic/lib/sentence-of-the-day-tools";
import { rewriterTools } from "@/features/linguistic/lib/rewriter-tools";
import { lessonTools } from "@/features/linguistic/lib/lesson-tools";
import { poetEngineTools } from "@/features/linguistic/lib/poet-engine-tools";
import { languageTesterTools } from "@/features/linguistic/lib/language-tester-tools";
import { roleplayTools } from "@/features/linguistic/lib/roleplay-tools";
import { visionConverterTools } from "@/features/tools/lib/vision-converter-tools";
import { ingredientsTools } from "@/features/tools/lib/ingredients-tools";
import { nutritionTools } from "@/features/tools/lib/nutrition-tools";
import { recipeFinderTools } from "@/features/tools/lib/recipe-finder-tools";
import { socialPostsTools } from "@/features/tools/lib/social-posts-tools";
import { promptGeneratorTools } from "@/features/tools/lib/prompt-generator-tools";
import { flexibleWriterTools } from "@/features/tools/lib/flexible-writer-tools";
import { diagramTools } from "@/features/tools/lib/diagram-tools";
import { creativeAssetsTools } from "@/features/tools/lib/creative-assets-tools";
import { chartsTools } from "@/features/tools/lib/charts-tools";
import { rssTools } from "@/features/tools/rss/lib/rss-tools";
import { aiDetectorTools } from "@/features/tools/lib/ai-detector-tools";
import { webSearchTools } from "@/features/tools/lib/web-search-tools";
import { markdownViewerTools } from "@/features/tools/lib/markdown-viewer-tools";

export type AreaId = "learning" | "practice" | "linguistic" | "tools" | "admin";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

export interface NavGroup {
  /** Shown above the group. Omit for an unlabelled list. */
  label?: string;
  items: NavItem[];
}

export interface AreaDefinition {
  title: string;
  icon: LucideIcon;
  groups: NavGroup[];
}

/** Maps a tool registry entry to a sidebar item. */
function fromTools(tools: LearningTool[]): NavItem[] {
  return tools.map((tool) => ({ label: tool.shortTitle, href: tool.href, icon: tool.icon }));
}

/** Like fromTools, with an "All Tools" link first. */
function withAll(allHref: string, tools: LearningTool[]): NavItem[] {
  return [{ label: "All Tools", href: allHref, icon: LayoutGrid }, ...fromTools(tools)];
}

export const AREAS: Record<AreaId, AreaDefinition> = {
  learning: {
    title: "Learning",
    icon: GraduationCap,
    groups: [
      {
        items: [
          { label: "Explainer", href: "/learning/explainer", icon: LayoutGrid },
          { label: "Guides", href: "/learning/guides", icon: LayoutGrid },
          { label: "Roadmap", href: "/learning/roadmap", icon: MapPinned },
          ...fromTools(memoryHelperTools),
          { label: "Motivation", href: "/learning/motivation", icon: LayoutGrid },
          ...fromTools(projectsTools),
          ...fromTools(resourceSuggestorTools),
          ...fromTools(skillArchitectTools),
          { label: "Tutor", href: "/learning/tutor", icon: LayoutGrid },
          ...fromTools(conceptualBridgeTools),
        ],
      },
    ],
  },

  practice: {
    title: "Practice",
    icon: Dumbbell,
    groups: [
      { label: "Assessment", items: fromTools(testingPortalTools) },
      { label: "Feedback", items: fromTools(graderTools) },
      { label: "Reasoning & Logic", items: fromTools(reasoningTools) },
      { label: "Communication & EQ", items: fromTools(communicationTools) },
      { label: "Simulations", items: fromTools(simulationTools) },
    ],
  },

  linguistic: {
    title: "Linguistic",
    icon: Languages,
    groups: [
      { label: "Idioms", items: fromTools(idiomsTools) },
      { label: "Word of the Day", items: fromTools(wordOfTheDayTools) },
      { label: "Sentence of the Day", items: fromTools(sentenceOfTheDayTools) },
      { label: "Translator", items: fromTools(translatorTools) },
      { label: "Rewriter", items: fromTools(rewriterTools) },
      { label: "Lesson", items: fromTools(lessonTools) },
      { label: "Poet Engine", items: fromTools(poetEngineTools) },
      { label: "Language Tester", items: withAll("/linguistic/language-tester", languageTesterTools) },
      { label: "Simulator", items: withAll("/linguistic/simulator", simulatorTools) },
      { label: "Roleplay", items: withAll("/linguistic/roleplay", roleplayTools) },
    ],
  },

  tools: {
    title: "Tools",
    icon: Wrench,
    groups: [
      { label: "Visual", items: fromTools([...visionConverterTools, ...diagramTools, ...chartsTools]) },
      {
        label: "Content",
        items: fromTools([
          ...socialPostsTools,
          ...creativeAssetsTools,
          ...flexibleWriterTools,
          ...promptGeneratorTools,
          ...aiDetectorTools,
          ...markdownViewerTools,
        ]),
      },
      { label: "Search", items: fromTools(webSearchTools) },
      { label: "Reading", items: fromTools(rssTools) },
      { label: "Lifestyle", items: fromTools([...ingredientsTools, ...nutritionTools, ...recipeFinderTools]) },
    ],
  },

  admin: {
    title: "Admin",
    icon: ShieldCheck,
    groups: [
      {
        label: "Management",
        items: [
          { label: "User Management", href: "/admin/users", icon: Users },
          { label: "Page Manager", href: "/admin/pages", icon: Files },
          { label: "Billing & Subscription", href: "/admin/billing", icon: CreditCard },
          { label: "System Settings", href: "/admin/settings", icon: Settings },
        ],
      },
    ],
  },
};
