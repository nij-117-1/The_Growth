/** A skill tree as a Markdown checklist, for notes or printing. Pure. */
import type { SkillArchitectTree } from "../types";

export function treeToMarkdown(tree: SkillArchitectTree): string {
  const done = new Set(tree.completed_skills);
  const levels = tree.response.skill_tree_levels.map((level, index) =>
    [
      `## ${index + 1}. ${level.level_name}`,
      "",
      ...level.root_skills.map(
        (skill, position) => `- [${done.has(level.root_skill_ids?.[position] ?? "") ? "x" : " "}] ${skill}`,
      ),
      "",
      `**Proof of mastery:** ${level.proof_of_mastery}`,
      "",
      `**Unlock condition:** ${level.unlock_condition}`,
    ].join("\n"),
  );
  return [`# ${tree.topic}`, ...levels].join("\n\n") + "\n";
}
