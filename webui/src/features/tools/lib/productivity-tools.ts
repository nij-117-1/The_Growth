// src/features/tools/lib/productivity-tools.ts
/**
 * Tool registries for the Tools sidebar and area page, grouped the same way the
 * area page shows them: assistant, productivity, writing, and speech.
 */
import { Bell, Bot, Brain, CheckSquare, Flame, MessageSquareText, Timer, Volume2, Wand2 } from "lucide-react";
import type { LearningTool } from "@/features/learning/lib/learning-tools";

export const assistantTools: LearningTool[] = [
  {
    id: "chatbot",
    title: "Chatbot",
    shortTitle: "Chatbot",
    description: "Chat with a persona. Each persona has its own system prompt, model settings, and saved chats.",
    href: "/tools/chatbot",
    icon: Bot,
    accent: "from-indigo-500/15 to-violet-500/15 text-indigo-500",
  },
];

export const productivityTools: LearningTool[] = [
  {
    id: "tasks",
    title: "Task Manager",
    shortTitle: "Tasks",
    description: "Organise tasks into lists, with subtasks and dates.",
    href: "/tools/tasks",
    icon: CheckSquare,
    accent: "from-blue-500/15 to-cyan-500/15 text-blue-500",
  },
  {
    id: "reminders",
    title: "Reminders",
    shortTitle: "Reminders",
    description: "Repeat reminders every few minutes, hours, or days, within your active hours and weekdays.",
    href: "/tools/reminders",
    icon: Bell,
    accent: "from-amber-500/15 to-yellow-500/15 text-amber-500",
  },
  {
    id: "habit-tracker",
    title: "Habit Tracker",
    shortTitle: "Habits",
    description: "Create daily habits, tick them off, and review streaks on the dashboard.",
    href: "/tools/habit-tracker",
    icon: Flame,
    accent: "from-orange-500/15 to-red-500/15 text-orange-500",
  },
  {
    id: "counter-countdown",
    title: "Counter & Countdown",
    shortTitle: "Counter",
    description: "Count toward a target, such as 8 glasses of water, or run a timed countdown with pause and reset.",
    href: "/tools/counter-countdown",
    icon: Timer,
    accent: "from-lime-500/15 to-green-500/15 text-lime-600",
  },
  {
    id: "brain-dump",
    title: "Brain Dump & Notes",
    shortTitle: "Brain Dump",
    description: "Get everything on your mind into one box, then search, tag with #hashtags, pin, and edit your notes.",
    href: "/tools/brain-dump",
    icon: Brain,
    accent: "from-pink-500/15 to-rose-500/15 text-pink-500",
  },
];

export const writingTools: LearningTool[] = [
  {
    id: "message-refiner",
    title: "Message Refiner",
    shortTitle: "Message Refiner",
    description: "Rewrite a draft message for the right tone, audience, and goal, with a subject line for emails.",
    href: "/tools/message-refiner",
    icon: MessageSquareText,
    accent: "from-sky-500/15 to-blue-500/15 text-sky-500",
  },
  {
    id: "prompt-refiner",
    title: "Prompt Refiner",
    shortTitle: "Prompt Refiner",
    description: "Turn a rough prompt into a clearer, more specific one an AI model can follow reliably.",
    href: "/tools/prompt-refiner",
    icon: Wand2,
    accent: "from-violet-500/15 to-fuchsia-500/15 text-violet-500",
  },
];

export const speechTools: LearningTool[] = [
  {
    id: "text-to-speech",
    title: "Text to Speech",
    shortTitle: "Text to Speech",
    description: "Type or paste text and hear it read aloud.",
    href: "/tools/text-to-speech",
    icon: Volume2,
    accent: "from-emerald-500/15 to-green-500/15 text-emerald-500",
  },
];
