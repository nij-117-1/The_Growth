// src/features/learning/lib/planning-tools.ts
/**
 * Planning & topic tools for the Learning sidebar and area page: what to study
 * next, topic lists, challenges, and task tracking. Each entry is a real route
 * under /learning.
 */
import { CalendarDays, PieChart, Trophy } from "lucide-react";
import type { LearningTool } from "./learning-tools";

export const planningTools: LearningTool[] = [
  {
    id: "challenges",
    title: "Challenge Giver",
    shortTitle: "Challenges",
    description: "Get a challenge sized to what you are learning, then check your answer.",
    href: "/test-yourself/challenges",
    icon: Trophy,
    accent: "from-amber-500/15 to-orange-500/15 text-amber-500",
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
    id: "topic-of-the-day",
    title: "Topic of the Day",
    shortTitle: "Topic of the Day",
    description: "Keep a list of broader topics and get a focused daily topic inside each one, with a small task for today.",
    href: "/learning/topic-of-the-day",
    icon: CalendarDays,
    accent: "from-rose-500/15 to-pink-500/15 text-rose-500",
  },
];
