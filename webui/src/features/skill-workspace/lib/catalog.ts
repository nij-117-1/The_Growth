/** Turns the app's navigation index and the user's agents into cards that can be added. Client-safe. */
import { Bot, FileText, type LucideIcon } from "lucide-react";
import { areaGroups, buildSearchIndex, locate, type SearchablePage } from "@/features/navigation/lib/nav-index";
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
  /** The identification label: the area the app belongs to, or "Agent". */
  label: string;
  icon: LucideIcon;
}

/** Menus, set-up screens and links that only redirect: not something to practise with. */
const NOT_APPS = new Set([
  "/dashboard", "/learning", "/learning/tools", "/practice", "/linguistic", "/tools",
  "/linguistic/language-profiles", "/chat", "/tools/rss", "/tools/brain-dump",
]);

/**
 * Whole sections left out, whatever the query string: management screens, chat agents (they are on
 * the Agents tab) and the old Explain app, which now redirects to those agents.
 */
const NOT_APP_SECTIONS = ["/settings", "/admin", "/agent-builder", "/chat/agents", "/learning/explainer"];

export function isApp(href: string): boolean {
  const path = href.split("?")[0];
  return !NOT_APPS.has(href) && !NOT_APP_SECTIONS.some((section) => path === section || path.startsWith(`${section}/`));
}

/** A board entry saved for something that is no longer listed as an app. It stays on disk, hidden. */
export const isRetiredKey = (key: string) => key.startsWith("app:") && !isApp(key.slice("app:".length));

export function buildApps(pages: SearchablePage[]): CatalogEntry[] {
  const links = visibleAreaLinks(false);
  const icons = new Map<string, LucideIcon>();
  for (const link of links) {
    icons.set(link.href, link.icon);
    for (const group of areaGroups(link, false)) for (const item of group.items) icons.set(item.href, item.icon);
  }
  return buildSearchIndex(false, pages)
    .filter((entry) => isApp(entry.href))
    .map((entry) => {
      const path = entry.href.split("?")[0];
      const area = locate(path, false).area;
      return {
        key: appKey(entry.href),
        title: entry.title,
        description: entry.description,
        href: entry.href,
        // Pages outside every area route keep the menu that lists them, for example "My Skills".
        label: area?.label ?? (["Pages", "Areas"].includes(entry.area) ? "App" : entry.area),
        icon: icons.get(entry.href) ?? area?.icon ?? FileText,
      };
    });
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
  "/tools/message-refiner": "builtin-writing-assistant",
  "/linguistic/translator": "builtin-language-helper",
  "/linguistic/reply": "builtin-language-helper",
  "/linguistic/politeness": "builtin-language-helper",
  "/linguistic/rewriter": "builtin-writer",
  "/linguistic/lesson": "builtin-language-tutor",
  "/linguistic/idioms": "builtin-language-explorer",
  "/linguistic/culture": "builtin-language-explorer",
  "/linguistic/word-family": "builtin-language-explorer",
  "/linguistic/poet-engine": "builtin-language-explorer",
  "/linguistic/story": "builtin-story-time",
  "/learning/motivation": "builtin-mindset-coach",
  "/learning/motivation/quote": "builtin-mindset-coach",
  "/learning/motivation/reflect": "builtin-mindset-coach",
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
  return { apps: apps.filter((app) => byKey.get(app.key) === app), byKey, replaced };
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
