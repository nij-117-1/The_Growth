/** Guided practice pages for communication and safety. Used by the Practice sidebar and hub. */
import { BookHeart, Ear, MessagesSquare, Mic, ShieldCheck } from "lucide-react";
import type { LearningTool } from "@/features/learning/lib/learning-tools";

const tool = (id: string, title: string, shortTitle: string, description: string, icon: LearningTool["icon"]): LearningTool => ({
  id, title, shortTitle, description, href: `/practice/${id}`, icon, accent: "from-sky-500/15 to-indigo-500/15 text-sky-500",
});

export const lifeSkillsTools: LearningTool[] = [
  tool("communication", "Communication home", "Communication", "Choose what you want to get better at and take one next step.", MessagesSquare),
  tool("speech-rehearsal", "Speech Rehearsal", "Rehearsal", "Record a talk, play it back and set one goal for the next take.", Mic),
  tool("story-bank", "Story Bank", "Stories", "Shape a true story and practise telling it at different lengths.", BookHeart),
  tool("listen-back", "Listen and play back", "Listen back", "Hear a short talk once, then say what mattered.", Ear),
  tool("safety-training", "Safety drills and courses", "Safety", "Awareness scenes, compression rhythm and your course dates.", ShieldCheck),
];
