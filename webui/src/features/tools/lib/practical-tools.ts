/** Everyday practical-life tools. Used by the Tools sidebar and All page. */
import { Car, House, Luggage, ShieldAlert, Sparkles, UtensilsCrossed } from "lucide-react";
import type { LearningTool } from "@/features/learning/lib/learning-tools";

const tool = (href: string, title: string, shortTitle: string, description: string, icon: LearningTool["icon"]): LearningTool => ({
  id: href.split("/").at(-1)!, title, shortTitle, description, href, icon, accent: "from-amber-500/15 to-orange-500/15 text-amber-500",
});

export const practicalTools: LearningTool[] = [
  tool("/tools/spot-scam", "Spot the scam", "Spot the scam", "Practise finding the warning signs in made-up messages.", ShieldAlert),
  tool("/tools/ask-ai", "Ask AI well", "Ask AI well", "Write a better request and check the answer.", Sparkles),
  tool("/tools/recipe-finder/cookbook", "My cookbook", "Cookbook", "Dishes you have cooked, with your notes.", UtensilsCrossed),
  tool("/tools/home-routine", "Home routine", "Home routine", "A simple cleaning and home care routine.", House),
  tool("/tools/driving-log", "Driving hours log", "Driving log", "Record supervised driving hours and skills.", Car),
  tool("/tools/trip-checklist", "Trip checklist", "Trip checklist", "What to sort out before you travel.", Luggage),
];
