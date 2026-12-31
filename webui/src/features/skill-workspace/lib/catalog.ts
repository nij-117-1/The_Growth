/** Turns the app's navigation index and the user's agents into cards that can be added. Client-safe. */
import { Bot, FileText, type LucideIcon } from "lucide-react";
import { REPLACED_AGENTS } from "../../agent-builder/lib/replaced-agents";
import { APP_PLACES, FOLDED_APPS, GENERAL_CATEGORIES, HIDDEN_APPS, MOVED_ADDRESSES, OTHER_CATEGORY, type AppGroup } from "@/features/navigation/lib/app-categories";
import { areaGroups, buildSearchIndex, type SearchablePage } from "@/features/navigation/lib/nav-index";
import { visibleAreaLinks } from "@/features/navigation/lib/area-links";
import { agentKey, appKey } from "./items";

export interface WorkspaceAgent {
  id: string;
  name: string;
  description: string;
  source: string;
}

export interface CatalogEntry {
  key: string;
  title: string;
  description: string;
  href: string;
  /** The identification label: the catalogue category, or "Agent". */
  label: string;
  /** Position inside the category. Agents have none. */
  group?: AppGroup;
  /** Names of the tabs folded into this app, so searching for one finds it. */
  also?: string;
  icon: LucideIcon;
}

/** Menus, set-up screens and links that only redirect: not something to practise with. */
const NOT_APPS = new Set([
  "/dashboard", "/learning", "/learning/tools", "/learn", "/learn/tools", "/practice", "/linguistic", "/tools",
  "/linguistic/language-profiles", "/chat", "/general/rss",
  // Skill management: the skills are chosen here, so this page is not one to add to a board.
  "/skills",
]);

/**
 * Whole sections left out, whatever the query string: management screens, chat agents (they are on
 * the Agents tab) and the old Explain app, which now redirects to those agents.
 */
const NOT_APP_SECTIONS = ["/settings", "/admin", "/agent-builder", "/chat/agents", "/learning/explainer", "/dashboard"];

export function isApp(href: string): boolean {
  const path = href.split("?")[0];
  return !NOT_APPS.has(href) && !NOT_APP_SECTIONS.some((section) => path === section || path.startsWith(`${section}/`));
}

/** A board entry saved for something that is no longer listed as an app. It stays on disk, hidden. */
export const isRetiredKey = (key: string) => key.startsWith("app:") && !isApp(key.slice("app:".length));

/**
 * A row still at an address that moved, when its new address is already known to the catalogue. The
 * new row is the one offered, so the old one is hidden instead of appearing twice (or under Other).
 */
export function isStaleAddress(href: string, known: (href: string) => boolean): boolean {
  const cut = href.indexOf("?");
  const path = cut === -1 ? href : href.slice(0, cut);
  const query = cut === -1 ? "" : href.slice(cut);
  for (const [from, to] of MOVED_ADDRESSES) {
    if (path === from || path.startsWith(`${from}/`)) return known(`${to}${path.slice(from.length)}${query}`);
  }
  return false;
}

/** Every app page in catalogue order, including folded and hidden ones that a board may hold. */
export function buildApps(pages: SearchablePage[]): CatalogEntry[] {
  const links = visibleAreaLinks(false);
  const icons = new Map<string, LucideIcon>();
  for (const link of links) {
    icons.set(link.href, link.icon);
    for (const group of areaGroups(link, false)) for (const item of group.items) icons.set(item.href, item.icon);
  }
  const pageHrefs = new Set(pages.map((page) => page.href));
  const known = (href: string) => APP_PLACES.has(href) || Object.hasOwn(FOLDED_APPS, href) || HIDDEN_APPS.has(href) || pageHrefs.has(href);
  const found = buildSearchIndex(false, pages).filter((entry) => isApp(entry.href) && !isStaleAddress(entry.href, known));
  const titles = new Map(found.map((entry) => [entry.href, entry.title]));
  const position = (href: string) => APP_PLACES.get(href)?.position ?? APP_PLACES.size;
  // The title breaks ties, so apps that have no fixed place keep the same order on every load.
  return found
    .sort((a, b) => position(a.href) - position(b.href) || a.title.localeCompare(b.title))
    .map((entry) => {
      const also = Object.entries(FOLDED_APPS)
        .filter(([, parent]) => parent === entry.href)
        .map(([child]) => titles.get(child) ?? "")
        .join(" ")
        .trim();
      return {
        key: appKey(entry.href),
        title: entry.title,
        description: entry.description,
        href: entry.href,
        label: entry.category ?? OTHER_CATEGORY,
        group: APP_PLACES.get(entry.href)?.group,
        also: also || undefined,
        icon: icons.get(entry.href) ?? visibleAreaLinks(false).find((link) => entry.href.startsWith(`${link.href}/`))?.icon ?? FileText,
      };
    });
}

export interface CategorySection {
  title: string;
  count: number;
  groups: { name: string; apps: CatalogEntry[] }[];
}

/** Apps already in catalogue order, split into their categories and the groups inside them. */
export function byCategory(apps: CatalogEntry[]): CategorySection[] {
  const sections = new Map<string, CategorySection>();
  for (const app of apps) {
    const section = sections.get(app.label) ?? { title: app.label, count: 0, groups: [] };
    sections.set(app.label, section);
    const name = app.group ?? "Apps";
    const group = section.groups.at(-1);
    if (group?.name === name) group.apps.push(app);
    else section.groups.push({ name, apps: [app] });
    section.count++;
  }
  return [...sections.values()];
}

/**
 * Apps a prebuilt agent has taken over. The app is gone from the list (its page now redirects to
 * the agent), and a board that saved it shows the agent instead, while that agent is switched on.
 */
const REPLACED_BY_AGENT: Record<string, string> = {
  "/tools/social-posts": "builtin-social-posts",
  "/tools/creative-assets": "builtin-creative-assets",
  "/tools/prompt-generator": "builtin-prompt-engineer",
  "/tools/prompt-refiner": "builtin-prompt-engineer",
  "/tools/message-refiner": "builtin-writer",
  "/linguistic/translator": "builtin-language-helper",
  "/linguistic/reply": "builtin-language-helper",
  "/linguistic/politeness": "builtin-language-helper",
  "/linguistic/rewriter": "builtin-writer",
  "/linguistic/lesson": "builtin-language-tutor",
  "/linguistic/idioms": "builtin-language-explorer",
  "/linguistic/culture": "builtin-language-explorer",
  "/linguistic/word-family": "builtin-language-explorer",
  "/linguistic/poet-engine": "builtin-language-explorer",
  "/linguistic/story": "builtin-language-tutor",
  "/personal/motivation": "builtin-mindset-coach",
  "/personal/motivation/quote": "builtin-mindset-coach",
  "/personal/motivation/reflect": "builtin-mindset-coach",
};

/** Cards to offer, and a lookup in which a replaced app's saved key leads to its agent. */
export function withReplacements(apps: CatalogEntry[], agents: CatalogEntry[]) {
  const byKey = new Map([...apps, ...agents].map((entry) => [entry.key, entry]));
  /** Agent key to the app keys it took over. */
  const replaced = new Map<string, string[]>();
  for (const [href, agentId] of Object.entries(REPLACED_BY_AGENT)) {
    const agent = byKey.get(agentKey(agentId));
    if (!agent) continue;
    byKey.set(appKey(href), agent);
    replaced.set(agent.key, [...(replaced.get(agent.key) ?? []), appKey(href)]);
  }
  // A board that saved a merged agent shows its replacement.
  for (const [oldId, { id }] of Object.entries(REPLACED_AGENTS)) {
    const agent = byKey.get(agentKey(id));
    if (!agent) continue;
    byKey.set(agentKey(oldId), agent);
    replaced.set(agent.key, [...(replaced.get(agent.key) ?? []), agentKey(oldId)]);
  }
  for (const [child, parent] of Object.entries(FOLDED_APPS)) {
    const entry = byKey.get(appKey(parent));
    // A saved key for a tab whose page has gone still leads to its parent, so the board keeps working.
    if (!entry || byKey.get(appKey(child)) === entry) continue;
    byKey.set(appKey(child), entry);
    replaced.set(entry.key, [...(replaced.get(entry.key) ?? []), appKey(child)]);
  }
  const offered = apps.filter((app) => byKey.get(app.key) === app && !HIDDEN_APPS.has(app.href));
  return { apps: offered, byKey, replaced };
}

/**
 * The apps the By skill board offers. Personal and General apps are left out: they live on the
 * Dashboard, not in a skill. Boards that already hold one still resolve it through `byKey`.
 */
export function forSkillBoard(apps: CatalogEntry[]): CatalogEntry[] {
  return apps.filter((app) => !GENERAL_CATEGORIES.has(app.label));
}

/**
 * The order a board shows its cards in: apps in catalogue order, then agents by name. It ignores
 * the order they were added in, so adding one item never moves the others.
 */
export function boardOrder(cards: CatalogEntry[], catalogue: CatalogEntry[]): CatalogEntry[] {
  const rank = new Map(catalogue.map((entry, index) => [entry.key, index]));
  const place = (entry: CatalogEntry) => rank.get(entry.key) ?? Number.MAX_SAFE_INTEGER;
  return [...cards].sort((a, b) => place(a) - place(b) || a.title.localeCompare(b.title));
}

export function buildAgents(agents: WorkspaceAgent[]): CatalogEntry[] {
  return agents.map((agent) => ({
    key: agentKey(agent.id),
    title: agent.name,
    description: agent.description || `${agent.source} agent`,
    href: `/chat/agents?agent=${encodeURIComponent(agent.id)}`,
    label: "Agent",
    icon: Bot,
  }));
}
