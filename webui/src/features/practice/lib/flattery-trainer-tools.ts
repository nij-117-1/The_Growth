// src/features/practice/lib/flattery-trainer-tools.ts
/**
 * Tool registry for the Flattery Trainer.
 */
import type { LearningTool } from "@/features/learning/lib/learning-tools";
import { HeartHandshake } from "lucide-react";

export const flatteryTrainerTools: LearningTool[] = [
  {
    id: "flattery-trainer",
    title: "Flattery Trainer",
    shortTitle: "Flattery",
    description: "Practise compliments that are believed, in a short live conversation with coaching.",
    href: "/communicate/flattery-trainer",
    icon: HeartHandshake,
    accent: "from-rose-500/15 to-pink-500/15 text-rose-500",
  },
];
