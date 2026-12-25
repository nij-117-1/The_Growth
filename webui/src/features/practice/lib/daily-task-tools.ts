// src/features/practice/lib/daily-task-tools.ts
/**
 * Registry of the Task of the Day tool. Used by the Practice sidebar and hub.
 */
import { CalendarCheck } from "lucide-react";
import type { LearningTool } from "@/features/learning/lib/learning-tools";

export const dailyTaskTools: LearningTool[] = [
  {
    id: "daily-task",
    title: "Task of the Day",
    shortTitle: "Daily Task",
    description: "One small practice task for your subject today. Pick from three, and repeat or adjust your last five.",
    href: "/practice/daily-task",
    icon: CalendarCheck,
    accent: "from-emerald-500/15 to-teal-500/15 text-emerald-500",
  },
];
