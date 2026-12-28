/**
 * The sidebar follows an app's catalogue category, not the folder its page sits in, so Puzzles
 * under /practice shows the Think sidebar. Addresses do not change. Client-safe.
 */
import {
  BrainCircuit, ClipboardCheck, Compass, GraduationCap, HeartPulse, Languages, ListChecks, MessagesSquare,
  Palette, Shapes, UserRound, Wallet, Wrench, type LucideIcon,
} from "lucide-react";
import { AREAS, type AreaDefinition, type NavGroup } from "@/config/navigation-areas";
import { findExercise } from "@/features/gym/catalog";
import { APP_CATEGORIES, APP_GROUPS, APP_PLACES, FOLDED_APPS } from "./app-categories";
import { activeHref, areaGroups, buildSearchIndex, locate, type NavLocation } from "./nav-index";
import { visibleAreaLinks } from "./area-links";

export const CATEGORY_ICONS: Record<string, LucideIcon> = {
  Think: BrainCircuit,
  Communicate: MessagesSquare,
  Language: Languages,
  Create: Palette,
  Learn: GraduationCap,
  Remember: Compass,
  "Test yourself": ClipboardCheck,
  Wellbeing: HeartPulse,
  "Work and money": Wallet,
  Organise: ListChecks,
  Personal: UserRound,
  General: Wrench,
};

/** These have a sidebar of their own that is a journey or a workspace, so it stays. */
const OWN_SIDEBAR = ["/path", "/tasks", "/admin", "/agent-builder"];

/** Set-up pages that are not apps but belong with one category. */
const EXTRA_LINKS: Record<string, [title: string, href: string][]> = {
  Language: [["Language settings", "/linguistic/language-profiles"]],
};

const EXERCISE_CATEGORY = { create: "Create", studio: "Create", think: "Think", feel: "Wellbeing" } as const;

/** Other routes that belong to a listed app: its tabs, and what the old sidebars marked it for. */
const RELATED = new Map<string, string>();
for (const [child, parent] of Object.entries(FOLDED_APPS)) {
  const path = child.split("?")[0];
  if (path !== parent) RELATED.set(path, parent);
}
for (const area of Object.values(AREAS)) {
  for (const item of area.groups.flatMap((group) => group.items)) {
    for (const path of item.activePaths ?? []) if (APP_PLACES.has(item.href) && !APP_PLACES.has(path)) RELATED.set(path, item.href);
  }
}

const covers = (prefix: string, pathname: string) => pathname === prefix || pathname.startsWith(`${prefix}/`);

/** The category whose sidebar this page shows, or null to keep the area's own. */
export function categoryOf(pathname: string): string | null {
  if (OWN_SIDEBAR.some((prefix) => covers(prefix, pathname))) return null;
  const home = Object.entries(CATEGORY_HOME).find(([, href]) => href === pathname);
  if (home) return home[0];
  if (pathname.startsWith("/gym/x/")) {
    const exercise = findExercise(pathname.slice("/gym/x/".length));
    return exercise ? EXERCISE_CATEGORY[exercise.app] : null;
  }
  const extra = Object.entries(EXTRA_LINKS).find(([, links]) => links.some(([, href]) => covers(href, pathname)));
  if (extra) return extra[0];
  const href = activeHref(pathname, [...APP_PLACES.keys(), ...RELATED.keys()]);
  return href ? (APP_PLACES.get(RELATED.get(href) ?? href)?.category ?? null) : null;
}

/** Each category's own dashboard. Personal and General have one; skill categories live on the By skill view. */
const CATEGORY_HOME: Record<string, string> = { Personal: "/personal", General: "/general" };

export const categoryHref = (title: string) => CATEGORY_HOME[title] ?? "/dashboard?view=skill";

let cached: Map<string, AreaDefinition> | null = null;

function build(): Map<string, AreaDefinition> {
  const titles = new Map(buildSearchIndex(false, []).map((entry) => [entry.href, entry.title]));
  const icons = new Map<string, LucideIcon>();
  for (const link of visibleAreaLinks(false)) {
    for (const item of areaGroups(link, false).flatMap((group) => group.items)) icons.set(item.href, item.icon);
  }
  return new Map(
    APP_CATEGORIES.map(({ title, apps }) => {
      const icon = CATEGORY_ICONS[title] ?? Shapes;
      const item = (href: string, label: string) => ({
        label,
        href,
        icon: icons.get(href) ?? icon,
        activePaths: [...RELATED].filter(([, parent]) => parent === href).map(([path]) => path),
      });
      const groups: NavGroup[] = APP_GROUPS.flatMap((label) => {
        const items = (apps[label] ?? []).flatMap((entry) => {
          const href = typeof entry === "string" ? entry : entry[0];
          const name = titles.get(href);
          return name ? [item(href, name)] : [];
        });
        return items.length ? [{ label, items }] : [];
      });
      const extra = EXTRA_LINKS[title]?.map(([label, href]) => item(href, label));
      if (extra) groups.push({ label: "Set up", items: extra });
      return [title, { title, icon, homeHref: categoryHref(title), groups }] as const;
    }),
  );
}

/** The sidebar for a page's category, or null. */
export function categoryArea(pathname: string): AreaDefinition | null {
  const title = categoryOf(pathname);
  return title ? ((cached ??= build()).get(title) ?? null) : null;
}

/** Like `locate`, but a listed app is shown inside its category. */
export function locatePage(pathname: string, isAdmin: boolean): { area: Pick<NonNullable<NavLocation["area"]>, "label" | "href"> | null; item: NavLocation["item"] } {
  const category = categoryArea(pathname);
  if (!category) return locate(pathname, isAdmin);
  const items = category.groups.flatMap((group) => group.items);
  const href = activeHref(pathname, items.flatMap((item) => [item.href, ...(item.activePaths ?? [])]));
  const item = items.find((entry) => entry.href === href || entry.activePaths?.includes(href ?? "")) ?? null;
  return { area: { label: category.title, href: category.homeHref! }, item };
}
