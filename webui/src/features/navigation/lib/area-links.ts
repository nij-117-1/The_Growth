// src/features/navigation/lib/area-links.ts
/**
 * Top-level areas shown in the navbar (desktop) and the phone drawer.
 * `prefixes` decide which area is "current" for a given pathname.
 * Client-safe: no server imports.
 */
import {
  BookOpen,
  Bot,
  CheckSquare,
  GraduationCap,
  NotebookPen,
  Languages,
  LayoutDashboard,
  MessagesSquare,
  Sparkles,
  ShieldCheck,
  Sprout,
  Swords,
  Target,
  Wrench,
  Puzzle,
  type LucideIcon,
  Route,
} from "lucide-react";
import type { AreaId } from "@/config/navigation-areas";

export interface AreaLink {
  key: string;
  label: string;
  href: string;
  icon: LucideIcon;
  prefixes: string[];
  /** Matching sidebar area in src/config/navigation-areas.ts, if any. */
  areaId?: AreaId;
  adminOnly?: boolean;
  /** Shown first in the bar and drawer. The rest sit under "More". */
  primary?: boolean;
}

export const AREA_LINKS: AreaLink[] = [
  { key: "dashboard", label: "Today", href: "/dashboard", icon: LayoutDashboard, prefixes: ["/dashboard"], primary: true },
  { key: "path", label: "My Path", href: "/path", icon: Route, prefixes: ["/path", "/start"], areaId: "path", primary: true },
  { key: "gym", label: "Mind Gym", href: "/gym", icon: Sparkles, prefixes: ["/gym"], areaId: "gym", primary: true },
  { key: "learning", label: "Learning", href: "/learning", icon: GraduationCap, prefixes: ["/learning"], areaId: "learning", primary: true },
  { key: "practice", label: "Practice", href: "/practice", icon: Swords, prefixes: ["/practice"], areaId: "practice", primary: true },
  { key: "linguistic", label: "Linguistic", href: "/linguistic", icon: Languages, prefixes: ["/linguistic"], areaId: "linguistic", primary: true },
  { key: "growth", label: "My Growth", href: "/growth", icon: Sprout, prefixes: ["/growth"] },
  { key: "chat", label: "Chat", href: "/chat", icon: MessagesSquare, prefixes: ["/chat"] },
  { key: "tools", label: "Tools", href: "/tools", icon: Wrench, prefixes: ["/tools"], areaId: "tools" },
  { key: "utilities", label: "Utilities", href: "/utilities", icon: Puzzle, prefixes: ["/utilities"], areaId: "utilities" },
  { key: "notes", label: "Notes", href: "/personal/notes", icon: NotebookPen, prefixes: ["/personal/notes"] },
  { key: "reader", label: "Margin", href: "/learn/reader", icon: BookOpen, prefixes: ["/learn/reader"] },
  { key: "tasks", label: "Tasks", href: "/tasks", icon: CheckSquare, prefixes: ["/tasks"] },
  { key: "promise-land", label: "Promise Land", href: "/tasks/promise-land", icon: Target, prefixes: ["/tasks/promise-land"] },
  { key: "agents", label: "Agents", href: "/agent-builder", icon: Bot, prefixes: ["/agent-builder"] },
  { key: "admin", label: "Admin", href: "/admin", icon: ShieldCheck, prefixes: ["/admin"], areaId: "admin", adminOnly: true },
];

/** Length of the longest prefix of `link` that covers the path, or 0. */
function matchLength(pathname: string, link: AreaLink): number {
  return Math.max(0, ...link.prefixes.filter((p) => pathname === p || pathname.startsWith(`${p}/`)).map((p) => p.length));
}

/** The most specific area wins, so /tasks/promise-land marks Promise Land and not Tasks too. */
export function isAreaCurrent(pathname: string, link: AreaLink): boolean {
  const length = matchLength(pathname, link);
  return length > 0 && AREA_LINKS.every((other) => matchLength(pathname, other) <= length);
}

export function visibleAreaLinks(isAdmin: boolean): AreaLink[] {
  return AREA_LINKS.filter((link) => !link.adminOnly || isAdmin);
}
