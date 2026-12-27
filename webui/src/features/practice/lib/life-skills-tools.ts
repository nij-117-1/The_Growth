/** Guided communication pages (now under /communicate). Used by the Practice sidebar and hub. */
import { Mic } from "lucide-react";
import type { LearningTool } from "@/features/learning/lib/learning-tools";

const tool = (id: string, title: string, shortTitle: string, description: string, icon: LearningTool["icon"]): LearningTool => ({
  id, title, shortTitle, description, href: `/communicate/${id}`, icon, accent: "from-sky-500/15 to-indigo-500/15 text-sky-500",
});

export const lifeSkillsTools: LearningTool[] = [
  tool("extempore", "Extempore", "Extempore", "Speak on a topic, hear yourself back, rate yourself and compare with an AI rating. Keep your stories here.", Mic),
];
