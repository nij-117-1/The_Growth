// src/features/utilities/diagram/lib/catalog.ts
/**
 * Tool registry for Diagram Generator.
 */
import type { LearningTool } from "@/features/learning/lib/learning-tools";
import { GitBranch } from "lucide-react";

export const diagramTools: LearningTool[] = [
  {
    id: "diagram",
    title: "Diagram Generator",
    shortTitle: "Diagram",
    description: "Describe a process or system in words and get an editable diagram.",
    href: "/utilities/diagram",
    icon: GitBranch,
    accent: "from-slate-500/15 to-zinc-500/15 text-slate-500",
  },
];
