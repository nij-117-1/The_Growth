// src/features/navigation/lib/area-links.ts
/**
 * Top-level areas shown in the navbar (desktop) and the phone drawer.
 * `prefixes` decide which area is "current" for a given pathname.
 * Client-safe: no server imports.
 */
import {
  Bot,
  CheckSquare,
  Flame,
  GraduationCap,
  NotebookPen,
  Languages,
  LayoutDashboard,
  ShieldCheck,
  Swords,
  Target,
  Wrench,
  type LucideIcon,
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
}

export const AREA_LINKS: AreaLink[] = [
  { key: "dashboard", label: "Dashboard", href: "/dashboard", icon: LayoutDashboard, prefixes: ["/dashboard"] },
  { key: "learning", label: "Learning", href: "/learning", icon: GraduationCap, prefixes: ["/learning"], areaId: "learning" },
  { key: "practice", label: "Practice", href: "/practice", icon: Swords, prefixes: ["/practice"], areaId: "practice" },
  { key: "linguistic", label: "Linguistic", href: "/linguistic", icon: Languages, prefixes: ["/linguistic"], areaId: "linguistic" },
  { key: "tools", label: "Tools", href: "/tools", icon: Wrench, prefixes: ["/tools"], areaId: "tools" },
  { key: "notes", label: "Notes", href: "/notes", icon: NotebookPen, prefixes: ["/notes"] },
  { key: "tasks", label: "Tasks", href: "/tasks", icon: CheckSquare, prefixes: ["/tasks"] },
  { key: "habits", label: "Habits", href: "/habits", icon: Flame, prefixes: ["/habits"] },
  { key: "promise-land", label: "Promise Land", href: "/promise-land", icon: Target, prefixes: ["/promise-land"] },
  { key: "agents", label: "Agents", href: "/agent-builder", icon: Bot, prefixes: ["/agent-builder", "/chat"] },
  { key: "admin", label: "Admin", href: "/admin", icon: ShieldCheck, prefixes: ["/admin"], areaId: "admin", adminOnly: true },
];

export function isAreaCurrent(pathname: string, link: AreaLink): boolean {
  return link.prefixes.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

export function visibleAreaLinks(isAdmin: boolean): AreaLink[] {
  return AREA_LINKS.filter((link) => !link.adminOnly || isAdmin);
}
