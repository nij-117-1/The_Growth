/** The app catalogue for one user: every app, and the same apps split by category. Server only. */
import "server-only";
import { getPages } from "@/features/masteradmin/admin/actions/page-actions";
import { listWorkspaceAgents } from "@/features/skill-workspace/lib/agents";
import { buildAgents, buildApps, byCategory, withReplacements, type CategorySection } from "@/features/skill-workspace/lib/catalog";

export async function loadCatalogue(username: string): Promise<{ apps: ReturnType<typeof withReplacements>["apps"]; categories: CategorySection[] }> {
  let pages: Awaited<ReturnType<typeof getPages>> = [];
  try {
    pages = await getPages();
  } catch (error) {
    console.error("[Dashboard] Error loading pages:", error);
  }
  // The same list as "By skill": an app is left out when a switched-on agent has taken it over.
  const agents = await listWorkspaceAgents(username).catch((error) => {
    console.error("[Dashboard] Could not load agents:", error);
    return [];
  });
  const { apps } = withReplacements(buildApps(pages), buildAgents(agents));
  return { apps, categories: byCategory(apps) };
}

/** The section for one category, or an empty one, so a page never fails for a category with no apps. */
export function sectionOf(categories: CategorySection[], title: string): CategorySection {
  return categories.find((category) => category.title === title) ?? { title, count: 0, groups: [] };
}
