// src/features/learning/milestones/lib/tree-link.ts
/**
 * Links milestones to Skill Architect trees. A milestone stores the tree id and the id of one
 * root skill (root_skill_ids from skill-architect/lib/skill-ids.ts). It never copies tree data.
 * Pure functions over the stored tree shape.
 */
import type { StoredSkillTreeLevel } from "@/features/learning/skill-architect/types";
import type { TreeOption } from "../types";

export interface NodeInfo {
  id: string;
  name: string;
  levelName: string;
  howItWorks: string;
  proofOfMastery: string;
  unlockCondition: string;
}

/** Every root skill of a tree with the id it is tracked by. Skills without an id are skipped. */
export function treeNodes(levels: readonly StoredSkillTreeLevel[]): NodeInfo[] {
  return levels.flatMap((level) =>
    level.root_skills.flatMap((name, position) => {
      const id = level.root_skill_ids?.[position];
      return id
        ? [{ id, name, levelName: level.level_name, howItWorks: level.how_it_works, proofOfMastery: level.proof_of_mastery, unlockCondition: level.unlock_condition }]
        : [];
    }),
  );
}

export function findNode(levels: readonly StoredSkillTreeLevel[], nodeId: string): NodeInfo | null {
  return treeNodes(levels).find((n) => n.id === nodeId) ?? null;
}

export function toTreeOption(tree: { id: string; topic: string; response: { skill_tree_levels: StoredSkillTreeLevel[] } }): TreeOption {
  return {
    id: tree.id,
    topic: tree.topic,
    skills: treeNodes(tree.response.skill_tree_levels).map((n) => ({ id: n.id, name: n.name, level: n.levelName })),
  };
}

/** What a milestone's link points at now: the tree topic and skill name, or null when the tree or skill is gone. */
export function describeLink(
  milestone: { treeId?: string; nodeId?: string },
  trees: readonly TreeOption[],
): { topic: string; skill: string | null; broken: boolean } | null {
  if (!milestone.treeId) return null;
  const tree = trees.find((t) => t.id === milestone.treeId);
  if (!tree) return { topic: "", skill: null, broken: true };
  if (!milestone.nodeId) return { topic: tree.topic, skill: null, broken: false };
  const node = tree.skills.find((s) => s.id === milestone.nodeId);
  return { topic: tree.topic, skill: node?.name ?? null, broken: !node };
}
