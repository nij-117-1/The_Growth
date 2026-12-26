// src/features/dashboard/lib/hubs.ts
/**
 * Static content for the dashboard: hub cards, quick actions and settings links.
 * Edit these lists to add or remove a card.
 */
import {
  Bot,
  GraduationCap,
  KeyRound,
  UserCog,
  Languages,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Sprout,
  Swords,
  Wrench,
  BookOpen,
  BookOpenText,
  ClipboardCheck,
  type LucideIcon,
  Route,
} from "lucide-react";
import { LEGACY_CHAT_HREFS } from "@/features/chat/lib/chat-modes";

export interface HubConfig {
  key: string;
  title: string;
  tagline: string;
  description: string;
  href: string;
  /** Path prefixes whose pages count toward this hub. Defaults to "/<key>". */
  match?: string[];
  icon: LucideIcon;
  accent: string;
  adminOnly?: boolean;
}

export interface QuickAction {
  title: string;
  description: string;
  href: string;
  icon: LucideIcon;
  accent: string;
}

export type SettingsLink = QuickAction;

export function hubPages(hub: HubConfig, pages: { href: string }[]) {
  const prefixes = hub.match ?? [`/${hub.key}`];
  return pages.filter((p) => !LEGACY_CHAT_HREFS.has(p.href) && prefixes.some((prefix) => p.href.startsWith(prefix)));
}

export const HUBS: HubConfig[] = [
  {
    key: "path",
    title: "My Path",
    tagline: "Aim high",
    description: "Name your goal, see the stages to the top and get one clear thing to do today.",
    href: "/path",
    icon: Route,
    accent: "border-amber-500/20 bg-amber-500/10 text-amber-600 dark:text-amber-400",
  },
  {
    key: "gym",
    title: "Mind Gym",
    tagline: "Create, think, feel",
    description: "Ten-minute exercises for creativity, art, music and any craft, reasoning and emotional skills.",
    href: "/gym",
    icon: Sparkles,
    accent: "border-fuchsia-500/20 bg-fuchsia-500/10 text-fuchsia-600 dark:text-fuchsia-400",
  },
  {
    key: "learning",
    title: "Learning",
    tagline: "Understand deeply",
    description: "Explainers, tutors, roadmaps, skill trees, and project ideas.",
    href: "/learning",
    icon: GraduationCap,
    accent: "border-sky-500/20 bg-sky-500/10 text-sky-600 dark:text-sky-400",
  },
  {
    key: "practice",
    title: "Practice",
    tagline: "Sharpen skills",
    description: "Puzzles, debates, negotiation, bias training, and challenge games.",
    href: "/practice",
    icon: Swords,
    accent: "border-rose-500/20 bg-rose-500/10 text-rose-600 dark:text-rose-400",
  },
  {
    key: "linguistic",
    title: "Linguistic",
    tagline: "Master languages",
    description: "Idioms, lessons, translators, roleplay, poetry, and language tests.",
    href: "/linguistic",
    icon: Languages,
    accent: "border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  },
  {
    key: "growth",
    title: "My Growth",
    tagline: "See your progress",
    description: "Your next step, what is due today and a weekly review.",
    href: "/growth",
    icon: Sprout,
    accent: "border-teal-500/20 bg-teal-500/10 text-teal-600 dark:text-teal-400",
  },
  {
    key: "tools",
    title: "Tools",
    tagline: "Build faster",
    description: "Vision conversion, diagrams, charts, and content generators.",
    href: "/tools",
    icon: Wrench,
    accent: "border-amber-500/20 bg-amber-500/10 text-amber-600 dark:text-amber-400",
  },
  {
    key: "reader",
    title: "Margin",
    tagline: "Read and annotate",
    description: "Your PDF library with highlights, notes and pen marks on any device.",
    href: "/reader",
    icon: BookOpen,
    accent: "border-orange-500/20 bg-orange-500/10 text-orange-600 dark:text-orange-400",
  },
  {
    key: "agents",
    title: "Agents",
    tagline: "Automate work",
    description: "Build agents with their own model, tools and memory, and share them.",
    href: "/agent-builder",
    icon: Bot,
    accent: "border-indigo-500/20 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400",
  },
  {
    key: "admin",
    title: "Admin",
    tagline: "Manage the platform",
    description: "Users, pages, billing, and system settings.",
    href: "/admin",
    icon: ShieldCheck,
    accent: "border-violet-500/20 bg-violet-500/10 text-violet-600 dark:text-violet-400",
    adminOnly: true,
  },
];

export const QUICK_ACTIONS: QuickAction[] = [
  {
    title: "Explain a topic",
    description: "Break any subject down.",
    href: "/chat/agents?agent=builtin-explain",
    icon: BookOpenText,
    accent: "border-sky-500/20 bg-sky-500/10 text-sky-600 dark:text-sky-400",
  },
  {
    title: "Take a practice test",
    description: "Generate questions to answer.",
    href: "/practice/mcq",
    icon: ClipboardCheck,
    accent: "border-rose-500/20 bg-rose-500/10 text-rose-600 dark:text-rose-400",
  },
  {
    title: "Translate text",
    description: "Move between languages.",
    href: "/linguistic/translator",
    icon: Languages,
    accent: "border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  },
  {
    title: "Chat",
    description: "One chat for every agent.",
    href: "/chat",
    icon: MessageSquare,
    accent: "border-indigo-500/20 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400",
  },
];

export const SETTINGS_LINKS: SettingsLink[] = [
  {
    title: "Account and security",
    description: "Your roles, password, signed-in devices and appearance.",
    href: "/settings/account",
    icon: UserCog,
    accent: "border-primary/20 bg-primary/10 text-primary",
  },
  {
    title: "AI Settings",
    description: "Add your model name and API key, or use the shared key an admin has set up.",
    href: "/settings/ai",
    icon: KeyRound,
    accent: "border-primary/20 bg-primary/10 text-primary",
  },
];
