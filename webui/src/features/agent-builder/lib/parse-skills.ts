/** Reads and validates the skills an agent form or preview sends. Server only. */
import { validateSkillMetadata } from "@mastra/core/skills";
import type { SkillConfig } from "./agent-store";

/** Returns the skills, or a message saying what to fix. Fully blank rows are dropped. */
export function parseSkills(raw: string): SkillConfig[] | string {
  let rows: unknown;
  try {
    rows = JSON.parse(raw || "[]");
  } catch {
    return "Skill list is malformed.";
  }
  if (!Array.isArray(rows)) return "Skill list is malformed.";

  const seen = new Set<string>();
  const skills: SkillConfig[] = [];
  for (const row of rows as Array<Record<string, unknown> | null>) {
    const name = String(row?.name ?? "").trim();
    const description = String(row?.description ?? "").trim();
    const instructions = String(row?.instructions ?? "").trim();
    if (!name && !description && !instructions) continue;

    const result = validateSkillMetadata({ metadata: { name, description }, instructions });
    if (!result.valid) return `Skill "${name || "(unnamed)"}": ${result.errors.join(" ")}`;
    if (!instructions) return `Skill "${name}" needs instructions.`;
    if (seen.has(name)) return `Skill name "${name}" is used more than once.`;
    seen.add(name);
    skills.push({ name, description, instructions });
  }
  return skills;
}
