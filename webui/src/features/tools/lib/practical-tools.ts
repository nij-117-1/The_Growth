/** Everyday practical-life tools. Used by the Tools sidebar and All page. */
import { Luggage } from "lucide-react";
import type { LearningTool } from "@/features/learning/lib/learning-tools";

const tool = (href: string, title: string, shortTitle: string, description: string, icon: LearningTool["icon"]): LearningTool => ({
  id: href.split("/").at(-1)!, title, shortTitle, description, href, icon, accent: "from-amber-500/15 to-orange-500/15 text-amber-500",
});

export const practicalTools: LearningTool[] = [
  tool("/personal/trip-checklist", "Trip checklist", "Trip checklist", "What to sort out before you travel.", Luggage),
];
