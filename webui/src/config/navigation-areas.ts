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

export type AreaId = "learning" | "practice" | "linguistic" | "tools" | "admin";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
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
  return tools.map((tool) => ({ label: tool.shortTitle, href: tool.href, icon: tool.icon }));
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
    // Roadmap sits in its own "Planner" group at the top. Every other Learning
    // section keeps its category, label, and collapsible setting from learning-sections.ts.
    groups: (() => {
      const isRoadmap = (item: NavItem) => item.href === "/learning/roadmap";
      const roadmapItems = learningSections
        .flatMap((section) => fromTools(section.tools))
        .filter(isRoadmap);
      const categories = groupsFromSections(learningSections)
        .map((group) => ({ ...group, items: group.items.filter((item) => !isRoadmap(item)) }))
        .filter((group) => group.items.length > 0);
      return [{ label: "Planner", items: roadmapItems }, ...categories];
    })(),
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
