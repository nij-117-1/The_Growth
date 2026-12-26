/**
 * Skill focus: after a person opens an app from a skill board, the sidebars list only that skill's apps.
 * The choice is a session cookie. Client-safe and pure.
 */
import type { NavGroup } from "../../../config/navigation-areas";

export const SKILL_FOCUS_COOKIE = "skill-focus";

export interface SkillFocus {
  subjectId: string;
  name: string;
  /** The board's app hrefs, as stored. They may carry a query string. */
  hrefs: string[];
}

/** The path of an href, without its query string. */
export const pathOf = (href: string) => href.split("?")[0];

/**
 * Keeps the sidebar links whose page is on the skill's board, and drops groups left empty.
 * Matching is by path, so "/learning/explainer?tool=feynman" on the board keeps the Explain link.
 */
export function filterGroupsForFocus(groups: NavGroup[], hrefs: string[]): NavGroup[] {
  const paths = new Set(hrefs.map(pathOf));
  return groups
    .map((group) => ({ ...group, items: group.items.filter((item) => paths.has(pathOf(item.href))) }))
    .filter((group) => group.items.length > 0);
}
