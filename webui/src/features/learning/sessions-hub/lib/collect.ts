// src/features/learning/sessions-hub/lib/collect.ts
/**
 * Server-side: gathers the signed-in user's sessions from each feature. Each source is read
 * separately, so one failing feature does not hide the others; its id is returned in `failed`.
 */
import { listTreesAction } from "@/features/learning/skill-architect/actions/trees";
import { listOnePercentSessionsAction } from "@/features/learning/one-percent/actions/one-percent";
import { COURSE_BUILDER_TOOL_ID } from "@/features/learning/course-builder/lib/tool-id";
import { listToolSessionsAction } from "@/features/sessions/actions/sessions";
import { EXPLAINER_TOOLS, type HubItem, type HubToolId } from "../types";
import { conversationItems, courseItems, pathItems, skillTreeItems, sortNewestFirst } from "./hub-items";

export interface HubData {
  items: HubItem[];
  failed: HubToolId[];
}

export async function collectHubItems(): Promise<HubData> {
  const [trees, paths, courses, ...conversations] = await Promise.allSettled([
    listTreesAction(),
    listOnePercentSessionsAction(),
    listToolSessionsAction(COURSE_BUILDER_TOOL_ID),
    ...EXPLAINER_TOOLS.map((tool) => listToolSessionsAction(tool.sessionToolId)),
  ]);

  const items: HubItem[] = [];
  const failed: HubToolId[] = [];

  if (trees.status === "fulfilled") items.push(...skillTreeItems(trees.value));
  else failed.push("skill-architect");

  if (paths.status === "fulfilled") items.push(...pathItems(paths.value.sessions));
  else failed.push("one-percent");

  if (courses.status === "fulfilled") items.push(...courseItems(courses.value));
  else failed.push("course-builder");

  EXPLAINER_TOOLS.forEach((tool, index) => {
    const result = conversations[index];
    if (result.status === "fulfilled") items.push(...conversationItems(tool.id, tool.tab, result.value));
    else failed.push(tool.id);
  });

  return { items: sortNewestFirst(items), failed };
}
