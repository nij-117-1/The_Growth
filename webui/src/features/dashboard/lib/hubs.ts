// src/features/dashboard/lib/hubs.ts
/**
 * Static content for the dashboard: places, quick actions and settings links.
 * Edit these lists to add or remove a card.
 */
import {
  Bot,
  KeyRound,
  UserCog,
  Languages,
  MessageSquare,
  ShieldCheck,
  Sprout,
  BookOpenText,
  ClipboardCheck,
  type LucideIcon,
  Route,
} from "lucide-react";

export interface QuickAction {
  title: string;
  description: string;
  href: string;
  icon: LucideIcon;
  accent: string;
}

export type SettingsLink = QuickAction;

/** Areas that are places, not apps. Shown with the settings links at the end of the Overview. */
export const PLACES: (QuickAction & { adminOnly?: boolean })[] = [
  { title: "My Path", description: "Your goal and next step.", href: "/path", icon: Route, accent: "border-amber-500/20 bg-amber-500/10 text-amber-600 dark:text-amber-400" },
  { title: "My Growth", description: "Progress and weekly review.", href: "/growth", icon: Sprout, accent: "border-teal-500/20 bg-teal-500/10 text-teal-600 dark:text-teal-400" },
  { title: "Agents", description: "Build and share agents.", href: "/agent-builder", icon: Bot, accent: "border-indigo-500/20 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400" },
  { title: "Admin", description: "Users, pages and settings.", href: "/admin", icon: ShieldCheck, accent: "border-violet-500/20 bg-violet-500/10 text-violet-600 dark:text-violet-400", adminOnly: true },
];

export const QUICK_ACTIONS: QuickAction[] = [
  {
    title: "Explain a topic",
    description: "Break any subject down.",
    href: "/chat/agents?agent=builtin-explainer",
    icon: BookOpenText,
    accent: "border-sky-500/20 bg-sky-500/10 text-sky-600 dark:text-sky-400",
  },
  {
    title: "Take a practice test",
    description: "Generate questions to answer.",
    href: "/test-yourself/mcq",
    icon: ClipboardCheck,
    accent: "border-rose-500/20 bg-rose-500/10 text-rose-600 dark:text-rose-400",
  },
  {
    title: "Translate text",
    description: "Move between languages.",
    href: "/chat/agents?agent=builtin-language-helper",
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
