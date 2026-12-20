// src/features/practice/lib/simulator-tools.ts
/**
 * Tool registry for the Virtual Simulator.
 */
import type { LearningTool } from "@/features/learning/lib/learning-tools";
import { Terminal } from "lucide-react";

export const simulatorTools: LearningTool[] = [
  {
    id: "simulator",
    title: "Virtual Simulator",
    shortTitle: "Simulator",
    description: "Build a simulator for any environment or field, then practise in it: act, ask, plan, and check the goal.",
    href: "/practice/simulator",
    icon: Terminal,
    accent: "from-sky-500/15 to-indigo-500/15 text-sky-500",
  },
];
