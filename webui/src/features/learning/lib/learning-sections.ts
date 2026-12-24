// src/features/learning/lib/learning-sections.ts
/**
 * Single source of the Learning area's structure: the section names, their order,
 * and the tools in each. The Learning sidebar (src/config/navigation-areas.ts) and
 * the All Tools page (/learning/tools) both read from here, so they always match.
 * To add or move a tool, edit this file only.
 */
import { Lightbulb, ListChecks, ListTree, MapPinned, Network, Sparkles, Hammer, BookOpenText, GraduationCap, Target } from "lucide-react";
import type { LearningTool } from "@/features/learning/lib/learning-tools";
import type { ToolSection } from "@/features/learning/lib/tool-section";
import { memoryHelperTools } from "@/features/learning/lib/memory-helper-tools";
import { milestonesTools } from "@/features/learning/lib/milestones-tools";
import { motivationTools } from "@/features/learning/lib/motivation-tools";
import { planningTools } from "@/features/learning/lib/planning-tools";
import { projectsTools } from "@/features/learning/lib/projects-tools";
import { resourceSuggestorTools } from "@/features/learning/lib/resource-suggestor-tools";
import { trendsTools } from "@/features/learning/lib/trends-tools";
import { arxivTools } from "@/features/learning/lib/arxiv-tools";
import { adaptiveTutorTools } from "@/features/learning/lib/tutor-tools";
import { tutorChatTools } from "@/features/learning/lib/tutor-chat-tools";

const mapsTool: LearningTool = {
  id: "knowledge-map",
  title: "Maps & Skills",
  shortTitle: "Maps & Skills",
  description: "Grow a knowledge map from one starting idea, or break a domain into a level-by-level skill tree.",
  href: "/learning/knowledge-map",
  icon: Network,
  accent: "from-teal-400 to-cyan-500 text-white",
};

const explainTool: LearningTool = {
  id: "explain",
  title: "Explain",
  shortTitle: "Explain",
  description: "Quick, simple (Feynman), Socratic, and Conceptual Bridge explanations of any topic.",
  href: "/learning/explainer",
  icon: BookOpenText,
  accent: "from-sky-500/15 to-indigo-500/15 text-sky-500",
};

const onePercentTool: LearningTool = {
  id: "one-percent",
  title: "How to Be 1%",
  shortTitle: "How to Be 1%",
  description: "Tell a coach the field you want to master. Get a plan based on what the most accomplished people do, and edit it.",
  href: "/learning/how-to-be-1-percent",
  icon: Target,
  accent: "from-rose-500/15 to-amber-500/15 text-rose-500",
};

const courseBuilderTool: LearningTool = {
  id: "course-builder",
  title: "Course Builder",
  shortTitle: "Course",
  description: "Build a topic one chapter at a time. Ask for the next chapter, and say what you expect in it.",
  href: "/learning/course-builder",
  icon: GraduationCap,
  accent: "from-violet-500/15 to-sky-500/15 text-violet-500",
};

const keyPointsTool: LearningTool = {
  id: "key-points",
  title: "Key Points",
  shortTitle: "Key Points",
  description: "See the main points of a topic first, then expand only the ones you want explained.",
  href: "/learning/key-points",
  icon: ListTree,
  accent: "from-amber-500/15 to-orange-500/15 text-amber-500",
};

const planTool: LearningTool = {
  id: "roadmap",
  title: "Plan",
  shortTitle: "Plan",
  description: "Long-term roadmaps, a daily study plan, and one next step for right now.",
  href: "/learning/roadmap",
  icon: MapPinned,
  accent: "from-orange-400 to-rose-500 text-white",
};

const tasksTool: LearningTool = {
  id: "learning-tasks",
  title: "Learning Tasks",
  shortTitle: "Tasks",
  description: "Keep a list of study tasks, and get mentor feedback with new ones from the Task Guide.",
  href: "/learning/tasks",
  icon: ListChecks,
  accent: "from-cyan-500/15 to-sky-500/15 text-cyan-500",
};

const nextTopicsTool: LearningTool = {
  id: "topic-suggestions",
  title: "Next Topics",
  shortTitle: "Next Topics",
  description: "Decide what to study next: saved topic suggestions, plus subtopics from what you have learned.",
  href: "/learning/topic-suggestions",
  icon: Lightbulb,
  accent: "from-emerald-500/15 to-green-500/15 text-emerald-500",
};

const projectsTool: LearningTool = { ...projectsTools[0], title: "Projects", shortTitle: "Projects",
  description: "Generate and save project ideas, get industry use cases, and turn one into a full blueprint.", icon: Hammer };

/** Picks the tools whose href is listed, keeping the registry's order. */
function pick(tools: LearningTool[], hrefs: string[]): LearningTool[] {
  return tools.filter((tool) => hrefs.includes(tool.href));
}

const motivationTool: LearningTool = {
  ...motivationTools[0],
  title: "Motivation",
  shortTitle: "Motivation",
  description: "A quote matched to your mood, and journaling prompts for reflection.",
  href: "/learning/motivation",
  icon: Sparkles,
};

/**
 * Sections follow how people study: plan it, learn it, choose what is next, remember it, build with it.
 * Each tool appears once. Hubs with tabs (Explain, Plan, Tasks, Projects, Adaptive Tutor) are one entry each.
 */
export const learningSections: ToolSection[] = [
  {
    id: "plan",
    label: "Plan",
    collapsible: true,
    tools: [planTool, tasksTool, mapsTool, ...milestonesTools],
  },
  {
    id: "learn",
    label: "Learn",
    collapsible: true,
    tools: [onePercentTool, explainTool, courseBuilderTool, keyPointsTool, ...adaptiveTutorTools, ...tutorChatTools],
  },
  {
    id: "next",
    label: "What's Next",
    collapsible: true,
    tools: [
      nextTopicsTool,
      ...pick(planningTools, ["/learning/pareto-topics", "/learning/topic-of-the-day"]),
      ...resourceSuggestorTools,
      ...trendsTools,
      ...arxivTools,
    ],
  },
  {
    id: "remember",
    label: "Remember",
    collapsible: true,
    tools: [...memoryHelperTools, ...pick(planningTools, ["/learning/challenges"])],
  },
  {
    id: "build",
    label: "Build & Motivation",
    collapsible: true,
    tools: [projectsTool, motivationTool],
  },
];
