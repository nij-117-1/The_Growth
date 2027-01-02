/** Everyday practical-life tools. Used by the Tools sidebar and All page. */
import { ListChecks } from "lucide-react";
import type { LearningTool } from "@/features/learning/lib/learning-tools";

const tool = (href: string, title: string, shortTitle: string, description: string, icon: LearningTool["icon"]): LearningTool => ({
  id: href.split("/").at(-1)!, title, shortTitle, description, href, icon, accent: "from-amber-500/15 to-orange-500/15 text-amber-500",
});

export const practicalTools: LearningTool[] = [
  tool("/personal/checklists", "Checklists", "Checklists", "Make a checklist for a trip or any job you repeat, and start it again.", ListChecks),
];
