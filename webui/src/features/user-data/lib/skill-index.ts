/**
 * The shape and rules of skills/<skillId>/index.json. Pure.
 * Unknown fields are kept, so a later version can add some without an older one removing them.
 */
import { z } from "zod";
import { MASTER_SUBJECT_KINDS } from "../../master-subject/types";
import { isSafeId } from "./skill-paths";

const id = z.string().refine(isSafeId, "Invalid id");

/** The difficulty to practise next (docs/GAME_RULES.md calls it the stage). */
export const SUBSKILL_LEVELS = ["easy", "normal", "hard", "expert"] as const;
export type SubskillLevel = (typeof SUBSKILL_LEVELS)[number];

const subskillSchema = z.looseObject({
  /** Fixed. Also the name of the subskill's folder. */
  id,
  name: z.string().trim().min(1).max(80),
  archived: z.boolean().default(false),
  /** Set when this subskill was merged. Its files stay; its work counts for the other one. */
  mergedInto: id.nullable().default(null),
  /** Missing until the person or an approved coach suggestion sets it. An unknown value reads as not set. */
  stage: z.enum(SUBSKILL_LEVELS).optional().catch(undefined),
  stageBy: z.enum(["you", "coach"]).optional().catch(undefined),
});

export const skillIndexSchema = z
  .looseObject({
    version: z.literal(1),
    /** Fixed. Also the name of the skill's folder. */
    id,
    name: z.string().trim().min(1).max(80),
    kind: z.enum(MASTER_SUBJECT_KINDS),
    archived: z.boolean().default(false),
    /** In the order the person sees. */
    subskills: z.array(subskillSchema).default([]),
    createdAt: z.string(),
    updatedAt: z.string(),
  })
  .superRefine((index, context) => {
    const ids = new Set(index.subskills.map((item) => item.id));
    if (ids.size !== index.subskills.length) context.addIssue({ code: "custom", message: "Two subskills have the same id" });
    for (const item of index.subskills) {
      if (item.mergedInto !== null && finalSubskillId(index, item.id) === null) {
        context.addIssue({ code: "custom", message: "A merged subskill must lead to one that exists" });
      }
    }
  });

export type SkillIndex = z.infer<typeof skillIndexSchema>;
export type Subskill = z.infer<typeof subskillSchema>;

/** The subskill that work for `subskillId` belongs to now, after merges. Null when unknown or circular. */
export function finalSubskillId(index: { subskills: readonly Pick<Subskill, "id" | "mergedInto">[] }, subskillId: string): string | null {
  const byId = new Map(index.subskills.map((item) => [item.id, item]));
  const seen = new Set<string>();
  let current = byId.get(subskillId);
  while (current && current.mergedInto !== null) {
    if (seen.has(current.id)) return null;
    seen.add(current.id);
    current = byId.get(current.mergedInto);
  }
  return current?.id ?? null;
}
