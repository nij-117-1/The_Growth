// src/config/navigation-areas.ts
/**
 * Single source of truth for the sidebar of every area (Learning, Practice,
 * Linguistic, Tools, Admin). To add, rename, or regroup a link, edit this file
 * only. The area layouts and the shared <AreaShell> render from it.
 *
 * This module is imported by a client component, so it must not import server-only code.
 */
import {
  Dumbbell,
  Files,
  GraduationCap,
  Languages,
  CreditCard,
  Brush,
  Flag,
  FolderOpen,
  HeartHandshake,
  Lightbulb,
  BedDouble,
  Brain,
  Gauge,
  ListChecks,
  ChartNoAxesColumn,
  Map as MapIcon,
  Megaphone,
  Route,
  Swords,
  UserCheck,
  Puzzle,
  Sparkles,
  Sun,
  Settings,
  ShieldCheck,
  Users,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import type { LearningTool } from "@/features/learning/lib/learning-tools";
import { learningSections } from "@/features/learning/lib/learning-sections";
import type { ToolSection } from "@/features/learning/lib/tool-section";
import { practiceSections } from "@/features/practice/lib/practice-sections";
import { linguisticSections } from "@/features/linguistic/lib/linguistic-sections";
import { toolsSections } from "@/features/tools/lib/tools-sections";
import { utilitiesSections } from "@/features/utilities/lib/utilities-sections";

export type AreaId = "learning" | "practice" | "linguistic" | "tools" | "utilities" | "gym" | "path" | "admin";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  /** Other routes that keep this item marked. */
  activePaths?: string[];
}

export interface NavGroup {
  /** Shown above the group. Omit for an unlabelled list. */
  label?: string;
  items: NavItem[];
  /** Renders the label as a dropdown. The group opens when it holds the current page. */
  collapsible?: boolean;
}

export interface AreaDefinition {
  title: string;
  icon: LucideIcon;
  /** When set, the area title at the top of the sidebar links here. */
  homeHref?: string;
  /** Taller rows and icon-mode dividers between groups. Used by Learning. */
  comfortableNav?: boolean;
  groups: NavGroup[];
}

/** Maps a tool registry entry to a sidebar item. */
function fromTools(tools: LearningTool[]): NavItem[] {
  return tools.map((tool) => ({ label: tool.shortTitle, href: tool.href, icon: tool.icon, activePaths: tool.activePaths }));
}

/**
 * Builds sidebar groups from an area's shared sections (see the *-sections.ts files).
 * The All page for the same area reads those sections too, so the two always match.
 */
function groupsFromSections(sections: ToolSection[]): NavGroup[] {
  return sections.map((section) => ({
    label: section.label,
    collapsible: section.collapsible,
    items: [...(section.hubs ?? []), ...fromTools(section.tools)],
  }));
}

export const AREAS: Record<AreaId, AreaDefinition> = {
  learning: {
    title: "Learning",
    icon: GraduationCap,
    homeHref: "/learning/tools",
    comfortableNav: true,
    groups: groupsFromSections(learningSections),
  },

  practice: {
    title: "Practice",
    icon: Dumbbell,
    groups: groupsFromSections(practiceSections),
  },

  linguistic: {
    title: "Linguistic",
    icon: Languages,
    groups: groupsFromSections(linguisticSections),
  },

  tools: {
    title: "Tools",
    icon: Wrench,
    groups: groupsFromSections(toolsSections),
  },

  utilities: {
    title: "Utilities",
    icon: Puzzle,
    groups: groupsFromSections(utilitiesSections),
  },

  path: {
    title: "My Path",
    icon: Route,
    homeHref: "/path",
    groups: [
      { items: [{ label: "Today", href: "/path", icon: Sun }, { label: "Path map", href: "/path/map", icon: MapIcon }, { label: "My goal", href: "/start", icon: Flag }] },
      {
        label: "Grow",
        items: [
          { label: "Mastery", href: "/test-yourself/mastery", icon: GraduationCap },
          { label: "Scoreboard", href: "/test-yourself/scores", icon: ChartNoAxesColumn },
          { label: "Real situations", href: "/communicate/real-situations", icon: Swords },
          { label: "Body and recovery", href: "/path/recovery", icon: BedDouble },
        ],
      },
      {
        label: "People",
        items: [
          { label: "Coach circle", href: "/path/coach", icon: UserCheck },
          { label: "Get known", href: "/path/known", icon: Megaphone },
        ],
      },
    ],
  },

  gym: {
    title: "Mind Gym",
    icon: Sparkles,
    homeHref: "/gym",
    groups: [
      { items: [{ label: "Today", href: "/gym", icon: Sun }, { label: "Daily session", href: "/think/session", icon: ListChecks }] },
      {
        label: "Train",
        items: [
          { label: "Create", href: "/gym/create", icon: Lightbulb },
          { label: "Studio", href: "/gym/studio", icon: Brush },
          { label: "Think", href: "/think", icon: Puzzle },
          { label: "Memory", href: "/remember/memory", icon: Brain },
          { label: "Feel", href: "/wellbeing/feel", icon: HeartHandshake },
        ],
      },
      { label: "Yours", items: [{ label: "Check-in", href: "/test-yourself/brain-check-in", icon: Gauge }, { label: "My work", href: "/gym/work", icon: FolderOpen }] },
    ],
  },

  admin: {
    title: "Admin",
    icon: ShieldCheck,
    groups: [
      {
        label: "Management",
        items: [
          { label: "User Management", href: "/admin/users", icon: Users },
          { label: "Page Manager", href: "/admin/pages", icon: Files },
          { label: "Billing & Subscription", href: "/admin/billing", icon: CreditCard },
          { label: "System Settings", href: "/admin/settings", icon: Settings },
        ],
      },
    ],
  },
};
