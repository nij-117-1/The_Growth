// src/features/menu-hubs/lib/hub-groups.tsx
/**
 * Turns each hub's source data into HubGroups. Icons become elements here, on the server or the
 * client, so the lists can cross from a server page to the client hub without passing functions.
 */
import type { ToolSection } from "@/features/learning/lib/tool-section";
import type { CategorySection } from "@/features/skill-workspace/lib/catalog";
import type { HubGroup } from "@/features/menu-hubs/lib/hub-types";

/** Groups from an area's sections (Tools, Utilities, Practice), in the same order as the sidebar. */
export function groupsFromToolSections(sections: ToolSection[], keywords: Record<string, string> = {}): HubGroup[] {
  return sections.map((section) => ({
    id: section.id,
    label: section.label ?? "Apps",
    items: section.tools.map((tool) => {
      const Icon = tool.icon;
      return {
        id: tool.id,
        title: tool.title,
        description: tool.description,
        href: tool.href,
        keywords: [tool.shortTitle, keywords[tool.id]].filter(Boolean).join(" "),
        icon: <Icon className="size-5" aria-hidden="true" />,
      };
    }),
  }));
}

/** Groups from one catalogue category (General, Personal), in the order the catalogue sets. */
export function groupsFromCategory(section: CategorySection): HubGroup[] {
  return section.groups.map((group) => ({
    id: group.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    label: group.name,
    items: group.apps.map((app) => {
      const Icon = app.icon;
      return {
        id: app.key,
        title: app.title,
        description: app.description,
        href: app.href,
        keywords: app.also,
        icon: <Icon className="size-5" aria-hidden="true" />,
      };
    }),
  }));
}
