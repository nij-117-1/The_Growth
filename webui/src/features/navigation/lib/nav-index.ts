// src/features/navigation/lib/nav-index.ts
/**
 * One index of every destination, shared by search, the phone drawer, the subapp
 * sidebars and the breadcrumbs, so they cannot drift apart. Area sidebars still come from
 * src/config/navigation-areas.ts; this file adds the sections that are not areas there.
 * Client-safe: no server imports.
 */
import {
  Activity,
  Bell,
  Bot,
  Brain,
  CalendarCheck,
  CalendarClock,
  CheckSquare,
  KeyRound,
  LayoutDashboard,
  Network,
  Puzzle,
  ScrollText,
  ShieldCheck,
  Sparkles,
  Sprout,
  Target,
  Timer,
  UserCog,
  UserRound,
  NotebookPen,
  Layers,
} from "lucide-react";
import { AREAS, type NavGroup } from "@/config/navigation-areas";
import { LEGACY_CHAT_HREFS } from "@/features/chat/lib/chat-modes";
import { isAdminHref } from "./pins";
import { PAGE_DESCRIPTIONS } from "./page-descriptions";
import { APP_PLACES } from "./app-categories";
import { isAreaCurrent, visibleAreaLinks, type AreaLink } from "./area-links";

const GROWTH_GROUPS: NavGroup[] = [
  {
    items: [
      { label: "My Growth", href: "/growth", icon: Sprout },
      { label: "Weekly Review", href: "/personal/review", icon: CalendarCheck },
      { label: "Activity log", href: "/personal/log", icon: ScrollText },
    ],
  },
];

export const TASKS_TOOL_ITEMS = [
  { label: "Promise Land", href: "/tasks/promise-land", icon: Target },
  { label: "Reminders", href: "/tasks/reminders", icon: Bell },
  { label: "Counter & Countdown", href: "/tasks/counters", icon: Timer },
  { label: "Daily Schedule", href: "/tasks/daily-schedule", icon: CalendarClock },
];

const TASKS_GROUPS: NavGroup[] = [{ items: [{ label: "Task list", href: "/tasks", icon: CheckSquare }, ...TASKS_TOOL_ITEMS] }];

const SETTINGS_GROUPS: NavGroup[] = [
  {
    label: "Settings",
    items: [
      { label: "Account and security", href: "/settings/account", icon: UserCog },
      { label: "AI and speech", href: "/settings/ai", icon: KeyRound },
    ],
  },
];

function agentGroups(isAdmin: boolean): NavGroup[] {
  const groups: NavGroup[] = [
    {
      label: "Build",
      items: [
        { label: "My agents", href: "/agent-builder/setup", icon: Bot },
        { label: "Agents by skill", href: "/agent-builder/by-skill", icon: Layers },
        { label: "Prebuilt agents", href: "/agent-builder/prebuilt", icon: Sparkles },
        { label: "Prompt Studio", href: "/agent-builder/prompts", icon: ScrollText },
        { label: "Skill Studio", href: "/agent-builder/skills", icon: Puzzle },
        { label: "Remote agents", href: "/agent-builder/a2a", icon: Network },
      ],
    },
    {
      label: "Use",
      items: [
        { label: "Agent memory", href: "/agent-builder/memory", icon: Brain },
        { label: "My profile", href: "/agent-builder/profile", icon: UserRound },
        { label: "Skill notes", href: "/agent-builder/subject", icon: NotebookPen },
        { label: "Agent noticeboard", href: "/agent-builder/dashboard", icon: LayoutDashboard },
      ],
    },
  ];
  if (isAdmin) {
    groups.push({
      label: "Admin",
      items: [
        { label: "Approvals", href: "/agent-builder/admin-approvals", icon: ShieldCheck },
        { label: "Traces", href: "/agent-builder/traces", icon: Activity },
      ],
    });
  }
  return groups;
}

/** The pages inside one top-level area. Empty when the area is a single page. */
export function areaGroups(area: AreaLink | undefined, isAdmin: boolean): NavGroup[] {
  if (!area) return [];
  if (area.areaId) return AREAS[area.areaId].groups;
  if (area.key === "growth") return GROWTH_GROUPS;
  if (area.key === "agents") return agentGroups(isAdmin);
  if (area.key === "tasks" || area.key === "promise-land") return TASKS_GROUPS;
  return [];
}

export { agentGroups, SETTINGS_GROUPS };

/** The href of the item that covers the path, counting an item's other routes (`activePaths`). */
export function activeItemHref(pathname: string, items: { href: string; activePaths?: string[] }[]): string | null {
  const paths = items.flatMap((item) => [item.href, ...(item.activePaths ?? [])]);
  const best = activeHref(pathname, paths);
  return items.find((item) => item.href === best || item.activePaths?.includes(best ?? ""))?.href ?? null;
}

/** The longest href that covers the path, so a parent and its child are never both marked. */
export function activeHref(pathname: string, hrefs: string[]): string | null {
  let best: string | null = null;
  for (const href of hrefs) {
    if ((pathname === href || pathname.startsWith(`${href}/`)) && href.length > (best?.length ?? 0)) best = href;
  }
  return best;
}

export interface NavLocation {
  area: AreaLink | null;
  /** The sidebar entry that covers this page, if any. */
  item: { label: string; href: string } | null;
}

export function locate(pathname: string, isAdmin: boolean): NavLocation {
  const area = visibleAreaLinks(isAdmin).find((link) => isAreaCurrent(pathname, link)) ?? null;
  const settings = pathname.startsWith("/settings");
  const items = (settings ? SETTINGS_GROUPS : areaGroups(area ?? undefined, isAdmin)).flatMap((group) => group.items);
  const href = activeItemHref(pathname, items);
  return { area, item: items.find((item) => item.href === href) ?? null };
}

export interface SearchEntry {
  title: string;
  href: string;
  /** Area name shown beside the result. */
  area: string;
  description: string;
  /** Catalogue category, when the page is a listed app. */
  category?: string;
}

/** Real pages that no menu lists (they are opened from their area), so search can still find them. */
const EXTRA_PAGES: [area: string, title: string, href: string][] = [
  ["Skills", "Manage skills", "/skills"],
  ["Mind Gym", "Idea Gym", "/create/idea-gym"],
  ["Mind Gym", "Idea Mixer", "/create/mixer"],
  ["Mind Gym", "Emotion Check-in", "/personal/feel/check-in"],
  ["Mind Gym", "Pause and Reframe", "/personal/feel/pause"],
  ["Mind Gym", "Everyday Conversations", "/communicate/everyday-talk"],
  ["Mind Gym", "Memory palace", "/remember/memory/palace"],
  ["Mind Gym", "Colour trainer", "/create/studio/colour-trainer"],
  ["Mind Gym", "Ear trainer", "/create/studio/ear-trainer"],
  ["Mind Gym", "Figure drawing timer", "/create/studio/figure-timer"],
  ["Mind Gym", "Rhythm trainer", "/create/studio/rhythm-trainer"],
  ["Mind Gym", "Metronome", "/create/studio/metronome"],
  ["Mind Gym", "Chord and tune player", "/create/studio/chord-player"],
  ["Mind Gym", "Record and listen", "/create/studio/recorder"],
  ["Mind Gym", "Bias Trainer", "/think/bias"],
  ["Mind Gym", "Codebreaker", "/think/codes"],
  ["Mind Gym", "Signal Desk", "/think/codes/signals"],
  ["Mind Gym", "Steganography Lab", "/think/codes/stego"],
  ["Mind Gym", "Maths track", "/think/maths"],
  ["Mind Gym", "Focus session", "/think/focus-session"],
  ["Mind Gym", "Decision journal", "/personal/decisions"],
  ["Mind Gym", "My progress", "/gym/progress"],
  ["Mind Gym", "Stressed now", "/personal/feel/stress"],
  ["Mind Gym", "Wait ten minutes", "/personal/feel/wait"],
  ["Mind Gym", "Bounce back", "/personal/feel/bounce-back"],
  ["Mind Gym", "Feeling patterns", "/personal/feel/patterns"],
  ["Learning", "All learning tools", "/learning/tools"],
  ["Learning", "Course Builder", "/learn/course-builder"],
  ["Learning", "How to Be 1%", "/learn/how-to-be-1-percent"],
  ["Learning", "Create mnemonics", "/remember/memory-helper"],
  ["Learning", "Question Bank", "/remember/memory-questions"],
  ["Learning", "Memory Quiz", "/remember/memory-quiz"],
  ["Learning", "Saved revision sets", "/remember/memory-revision/sets"],
  ["Tools", "Brain Dump & Notes", "/tools/brain-dump"],
  ["Tools", "RSS Feed Manager", "/general/rss/manager"],
  ["Tools", "RSS Viewer", "/general/rss/viewer"],
  ["Chat", "Chat agents", "/chat/agents"],
  ["Chat", "Chat rooms", "/communicate/chat-rooms"],
  ["Body", "Body", "/personal/body"],
  ["Body", "Sleep", "/personal/body/sleep"],
  ["Body", "Timers", "/personal/body/timer"],
  ["People", "Hard conversation", "/communicate/hard-talk"],
  ["People", "Promises", "/personal/promises"],
  ["Money", "Money", "/personal/money-first-step"],
  ["Money", "Practice month", "/money/practice"],
  ["Money", "Calculators", "/personal/calculators"],
  ["Money", "Budget", "/personal/budget"],
  ["Career", "Job board", "/work/career"],
  ["Career", "CV", "/work/career/cv"],
  ["Career", "Choose a skill", "/work/career/choose"],
];

export interface SearchablePage {
  title: string;
  href: string;
  description: string;
}

/**
 * Everything the user may open. Sidebar entries come first so their names win; the page
 * manager's list only adds descriptions and pages that no menu has.
 */
export function buildSearchIndex(isAdmin: boolean, pages: SearchablePage[]): SearchEntry[] {
  const byHref = new Map<string, SearchEntry>();
  const add = (title: string, href: string, area: string, description = "") => {
    const known = byHref.get(href);
    if (!known) byHref.set(href, { title, href, area, description });
    else if (!known.description) known.description = description;
  };
  const links = visibleAreaLinks(isAdmin);
  for (const link of links) add(link.label, link.href, "Areas");
  for (const link of links) {
    for (const group of areaGroups(link, isAdmin)) {
      for (const item of group.items) add(item.label, item.href, link.label);
    }
  }
  for (const item of SETTINGS_GROUPS[0].items) add(item.label, item.href, "Settings");
  for (const [area, title, href] of EXTRA_PAGES) add(title, href, area);
  for (const page of pages) {
    // Seeded placeholders: nothing is routed below /dashboard, so these would open a 404.
    if (page.href.startsWith("/dashboard/")) continue;
    // Stored before the chat apps merged; "Chat" covers them.
    if (LEGACY_CHAT_HREFS.has(page.href)) continue;
    // A page manager entry must not reveal admin screens to other people.
    if (!isAdmin && isAdminHref(page.href)) continue;
    add(page.title, page.href, "Pages", page.description);
  }
  return [...byHref.values()].map((entry) => {
    const place = APP_PLACES.get(entry.href);
    return {
      ...entry,
      title: place?.title ?? entry.title,
      category: place?.category,
      description: entry.description || (PAGE_DESCRIPTIONS[entry.href]?.[0] ?? ""),
    };
  });
}

/** Every word of the query must appear; title matches rank first. */
export function searchEntries(entries: SearchEntry[], query: string): SearchEntry[] {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const scored: { entry: SearchEntry; score: number }[] = [];
  for (const entry of entries) {
    const title = entry.title.toLowerCase();
    const text = `${title} ${entry.area.toLowerCase()} ${entry.category?.toLowerCase() ?? ""} ${entry.description.toLowerCase()}`;
    if (!words.every((word) => text.includes(word))) continue;
    const score = title.startsWith(words[0]) ? 0 : words.every((word) => title.includes(word)) ? 1 : 2;
    scored.push({ entry, score });
  }
  return scored.sort((a, b) => a.score - b.score).map((item) => item.entry);
}
