// src/features/learning/lib/learning-sections.ts
/**
 * Single source of the Learning area's structure: the section names, their order,
 * and the tools in each. The Learning sidebar (src/config/navigation-areas.ts) and
 * the All Tools page (/learning/tools) both read from here, so they always match.
 * To add or move a tool, edit this file only.
 */
import { BookOpen, MapPinned, Network, Sparkles, type LucideIcon } from "lucide-react";
import type { LearningTool } from "@/features/learning/lib/learning-tools";
import { conceptualBridgeTools } from "@/features/learning/lib/conceptual-bridge-tools";
import { explainerTools } from "@/features/learning/lib/explainer-tools";
import { guidesTools } from "@/features/learning/lib/guides-tools";
import { memoryHelperTools } from "@/features/learning/lib/memory-helper-tools";
import { motivationTools } from "@/features/learning/lib/motivation-tools";
import { planningTools } from "@/features/learning/lib/planning-tools";
import { projectsTools } from "@/features/learning/lib/projects-tools";
import { resourceSuggestorTools } from "@/features/learning/lib/resource-suggestor-tools";
import { skillArchitectTools } from "@/features/learning/lib/skill-architect-tools";
import { tutorChatTools } from "@/features/learning/lib/tutor-chat-tools";
import { tutorTools } from "@/features/learning/lib/tutor-tools";

/** A sidebar link to a hub page (an "All ..." page), not a tool. */
export interface LearningHub {
  label: string;
  href: string;
  icon: LucideIcon;
}

export interface LearningSection {
  id: string;
  /** Group name. Omit for a standalone page with no category. */
  label?: string;
  /** Sidebar dropdown group. */
  collapsible?: boolean;
  /** Hub links shown first in the sidebar and as links on the page. */
  hubs?: LearningHub[];
  tools: LearningTool[];
}

const knowledgeMapTool: LearningTool = {
  id: "knowledge-map",
  title: "Knowledge Map",
  shortTitle: "Knowledge Map",
  description: "Grow a map of any subject from one starting idea, with AI-suggested branches and notes you keep.",
  href: "/learning/knowledge-map",
  icon: Network,
  accent: "from-teal-400 to-cyan-500 text-white",
};

const roadmapTool: LearningTool = {
  id: "roadmap",
  title: "Roadmap Planner",
  shortTitle: "Roadmap",
  description: "Generate AI-powered learning roadmaps with main points, subpoints, milestones, and progress tracking.",
  href: "/learning/roadmap",
  icon: MapPinned,
  accent: "from-orange-400 to-rose-500 text-white",
};

/** Picks the tools whose href is listed, keeping the registry's order. */
function pick(tools: LearningTool[], hrefs: string[]): LearningTool[] {
  return tools.filter((tool) => hrefs.includes(tool.href));
}

export const learningSections: LearningSection[] = [
  // Standalone page: no category, so it has no label.
  { id: "knowledge-map", tools: [knowledgeMapTool] },
  {
    id: "explainers",
    label: "Explainers",
    collapsible: true,
    tools: [...explainerTools, ...conceptualBridgeTools],
  },
  {
    id: "planning",
    label: "Planning",
    collapsible: true,
    tools: [
      roadmapTool,
      ...pick(planningTools, ["/learning/challenges", "/learning/next-topic-suggestor", "/learning/tasks", "/learning/what-to-do-now"]),
    ],
  },
  {
    id: "topics",
    label: "Topic Tools",
    collapsible: true,
    tools: [
      ...pick(planningTools, ["/learning/pareto-topics", "/learning/subtopic-lister", "/learning/topic-of-the-day", "/learning/topic-suggestions"]),
      ...resourceSuggestorTools,
    ],
  },
  {
    id: "guides",
    label: "Guides & Motivation",
    collapsible: true,
    hubs: [
      { label: "All Guides", href: "/learning/guides", icon: BookOpen },
      { label: "All Motivation", href: "/learning/motivation", icon: Sparkles },
    ],
    tools: [...guidesTools, ...motivationTools],
  },
  {
    id: "projects",
    label: "Projects & Skills",
    collapsible: true,
    tools: [...projectsTools, ...skillArchitectTools],
  },
  {
    id: "tutor",
    label: "Tutor",
    collapsible: true,
    tools: [...tutorTools, ...tutorChatTools],
  },
  {
    id: "memory",
    label: "Memory",
    collapsible: true,
    tools: memoryHelperTools,
  },
];
