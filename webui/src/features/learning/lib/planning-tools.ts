// src/features/learning/lib/planning-tools.ts
/**
 * Planning & topic tools for the Learning sidebar and area page: what to study
 * next, topic lists, challenges, and task tracking. Each entry is a real route
 * under /learning.
 */
import {
  CalendarDays,
  Compass,
  Lightbulb,
  ListChecks,
  ListTodo,
  ListTree,
  PieChart,
  Trophy,
} from "lucide-react";
import type { LearningTool } from "./learning-tools";

export const planningTools: LearningTool[] = [
  {
    id: "challenges",
    title: "Challenge Giver",
    shortTitle: "Challenges",
    description: "Get a challenge sized to what you are learning, then check your answer.",
    href: "/learning/challenges",
    icon: Trophy,
    accent: "from-amber-500/15 to-orange-500/15 text-amber-500",
  },
  {
    id: "next-topic-suggestor",
    title: "Next Topic Suggestor",
    shortTitle: "Next Topic",
    description: "Recommend the next topics to study, built on what you already know.",
    href: "/learning/next-topic-suggestor",
    icon: Compass,
    accent: "from-sky-500/15 to-cyan-500/15 text-sky-500",
  },
  {
    id: "pareto-topics",
    title: "80/20 Topics",
    shortTitle: "80/20 Topics",
    description: "Find the handful of topics that cover most of the day-to-day work in a field.",
    href: "/learning/pareto-topics",
    icon: PieChart,
    accent: "from-emerald-500/15 to-teal-500/15 text-emerald-500",
  },
  {
    id: "subtopic-lister",
    title: "Subtopic Lister",
    shortTitle: "Subtopics",
    description: "Suggest your next subtopics from what you have learned.",
    href: "/learning/subtopic-lister",
    icon: ListTree,
    accent: "from-violet-500/15 to-purple-500/15 text-violet-500",
  },
  {
    id: "learning-tasks",
    title: "Learning Tasks",
    shortTitle: "Learning Tasks",
    description: "Keep a list of study tasks and track what you have finished.",
    href: "/learning/tasks",
    icon: ListChecks,
    accent: "from-blue-500/15 to-indigo-500/15 text-blue-500",
  },
  {
    id: "topic-of-the-day",
    title: "Topic of the Day",
    shortTitle: "Topic of the Day",
    description: "Keep a list of broader topics and get a focused daily topic inside each one, with a small task for today.",
    href: "/learning/topic-of-the-day",
    icon: CalendarDays,
    accent: "from-rose-500/15 to-pink-500/15 text-rose-500",
  },
  {
    id: "topic-suggestions",
    title: "Topic Suggestions",
    shortTitle: "Topic Suggestions",
    description: "Next-topic recommendations that build on what you know, without repeating past ideas.",
    href: "/learning/topic-suggestions",
    icon: Lightbulb,
    accent: "from-yellow-500/15 to-amber-500/15 text-yellow-600",
  },
  {
    id: "what-to-do-now",
    title: "What To Do Now",
    shortTitle: "What To Do Now",
    description: "Pick one concrete study step for the time and energy you have right now.",
    href: "/learning/what-to-do-now",
    icon: ListTodo,
    accent: "from-green-500/15 to-lime-500/15 text-green-600",
  },
];
