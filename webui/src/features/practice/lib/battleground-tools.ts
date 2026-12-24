// src/features/practice/lib/battleground-tools.ts
/**
 * Tool registry for the Battleground Simulator.
 */
import type { LearningTool } from "@/features/learning/lib/learning-tools";
import { Swords } from "lucide-react";

export const battlegroundTools: LearningTool[] = [
  {
    id: "battleground",
    title: "Battleground Simulator",
    shortTitle: "Battleground",
    description: "Practise deciding under pressure: each move is scored, coached, and answered by an adapting opponent.",
    href: "/practice/battleground",
    icon: Swords,
    accent: "from-red-500/15 to-rose-500/15 text-red-500",
  },
];
