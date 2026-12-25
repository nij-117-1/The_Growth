/** Registry of the Trainer and the engines. Used by the Linguistic sidebar and hub. */
import {
  Blocks, Camera, CalendarCheck, Ear, Globe2, Hash, Landmark, Mail, Map as MapIcon, Network, BookOpen, AudioLines,
} from "lucide-react";
import type { LearningTool } from "@/features/learning/lib/learning-tools";

const tool = (id: string, title: string, shortTitle: string, description: string, icon: LearningTool["icon"], accent: string): LearningTool => ({
  id, title, shortTitle, description, href: `/linguistic/${id}`, icon, accent,
});

const EMERALD = "from-emerald-500/15 to-teal-500/15 text-emerald-500";
const SKY = "from-sky-500/15 to-indigo-500/15 text-sky-500";
const AMBER = "from-amber-500/15 to-orange-500/15 text-amber-500";

export const trainerTools: LearningTool[] = [
  tool("today", "Today's Session", "Today", "Review, learn one new thing and use it, in about ten minutes.", CalendarCheck, EMERALD),
  tool("everyday", "Everyday Life", "Everyday Life", "Words, phrases, signs and likely replies for real places.", MapIcon, EMERALD),
];

export const foundationTools: LearningTool[] = [
  tool("sounds", "Sounds and Script", "Sounds & Script", "Learn the letters and sounds, and tell similar ones apart.", AudioLines, SKY),
  tool("patterns", "Pattern Drill", "Patterns", "Take one sentence pattern and swap words until it comes easily.", Blocks, SKY),
  tool("numbers", "Numbers and Time", "Numbers", "Hear prices, times, dates and phone numbers, and type what you heard.", Hash, SKY),
];

export const dailyLifeTools: LearningTool[] = [
  tool("snap", "Snap and Learn", "Snap", "Photograph a sign, menu, label or bill and learn what it says.", Camera, AMBER),
  tool("overheard", "Overheard", "Overheard", "Listen to an announcement or shop talk and decide what to do.", Ear, AMBER),
  tool("reply", "Reply Helper", "Reply", "Understand a message or form and answer it.", Mail, AMBER),
  tool("politeness", "Politeness", "Politeness", "Say one thing to a friend, a stranger and your manager.", Landmark, AMBER),
];

export const exploreTools: LearningTool[] = [
  tool("story", "Story Time", "Story", "A short story at your level, using words you saved.", BookOpen, SKY),
  tool("culture", "Culture Guide", "Culture", "What to do, what to avoid, and why.", Globe2, SKY),
  tool("word-family", "Word Family", "Word Family", "See roots and related words, so one word unlocks several.", Network, SKY),
];
