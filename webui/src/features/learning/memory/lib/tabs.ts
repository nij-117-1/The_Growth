// src/features/learning/memory/lib/tabs.ts
/** The Memory app's tabs. Each tab is a route, so old URLs and query strings keep working. */
export const MEMORY_HOME = "/learning/memory-revision";

export const MEMORY_TABS = [
  { id: "today", label: "Today", href: MEMORY_HOME },
  { id: "questions", label: "Question bank", href: "/learning/memory-questions" },
  { id: "sets", label: "Saved sets", href: `${MEMORY_HOME}/sets` },
  { id: "create", label: "Create mnemonics", href: "/learning/memory-helper" },
] as const;

export type MemoryTabId = (typeof MEMORY_TABS)[number]["id"];

function under(pathname: string, base: string): boolean {
  return pathname === base || pathname.startsWith(`${base}/`);
}

/** Which tab to mark for a Memory route. The quiz is part of Today; a saved set belongs to Saved sets. */
export function activeMemoryTab(pathname: string): MemoryTabId {
  if (under(pathname, "/learning/memory-questions")) return "questions";
  if (under(pathname, "/learning/memory-helper")) return "create";
  if (pathname.startsWith(`${MEMORY_HOME}/`)) return "sets";
  return "today";
}
