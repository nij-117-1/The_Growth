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
    description: "Type commands on a simulated Kubernetes cluster, Linux, Docker, or any tool you name. Get the output and the next task.",
    href: "/practice/simulator",
    icon: Terminal,
    accent: "from-sky-500/15 to-indigo-500/15 text-sky-500",
  },
];
