import type { MilestoneDraft } from "@/features/learning/milestones/types";
import { findNode } from "@/features/learning/milestones/lib/tree-link";
import { getTree } from "@/features/learning/skill-architect/lib/db";

/** Same check the milestones page makes: a linked tree and skill must be the learner's and exist. */
export async function checkLinks(username: string, drafts: readonly MilestoneDraft[]): Promise<void> {
  for (const draft of drafts) {
    if (!draft.treeId) continue;
    const tree = await getTree(draft.treeId, username);
    if (!tree) throw new Error("The linked skill tree was not found.");
    if (draft.nodeId && !findNode(tree.response.skill_tree_levels, draft.nodeId)) throw new Error("The linked skill was not found in that tree.");
  }
}
