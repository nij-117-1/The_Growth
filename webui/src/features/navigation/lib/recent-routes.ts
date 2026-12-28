// src/features/navigation/lib/recent-routes.ts
/**
 * Device-local list of the last pages the user opened, kept in localStorage.
 * Powers "Continue where you left off" on the dashboard.
 */
export interface RecentRoute {
  href: string;
  title: string;
  visitedAt: string;
}

const KEY = "nav.recent-routes.v1";
const MAX = 6;
/** Pages that are navigation, not work, so they are not worth resuming. */
const IGNORED = new Set(["/dashboard", "/learning", "/practice", "/linguistic", "/tools", "/admin", "/personal/notes", "/learn/reader"]);

export function readRecentRoutes(): RecentRoute[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is RecentRoute =>
        typeof item === "object" &&
        item !== null &&
        typeof (item as RecentRoute).href === "string" &&
        typeof (item as RecentRoute).title === "string"
    );
  } catch {
    return [];
  }
}

export function recordRoute(href: string, title: string): void {
  if (!title || IGNORED.has(href)) return;
  try {
    const next: RecentRoute[] = [
      { href, title, visitedAt: new Date().toISOString() },
      ...readRecentRoutes().filter((r) => r.href !== href),
    ].slice(0, MAX);
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Storage blocked or full: resuming is a convenience only.
  }
}
