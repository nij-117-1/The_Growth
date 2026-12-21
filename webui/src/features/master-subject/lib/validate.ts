// src/features/master-subject/lib/validate.ts
/** Pure input validation for saving a subject. Used by the server action and by tests. */
import { z } from "zod";
import {
  MASTER_SUBJECT_CONSTRAINTS_MAX,
  MASTER_SUBJECT_DESCRIPTION_MAX,
  MASTER_SUBJECT_EQUIPMENT_MAX,
  MASTER_SUBJECT_GOAL_MAX,
  MASTER_SUBJECT_HOURS_MAX,
  MASTER_SUBJECT_KINDS,
  MASTER_SUBJECT_LEVELS,
  MASTER_SUBJECT_NAME_MAX,
  type MasterSubjectInput,
  type MasterSubjectKind,
  type MasterSubjectProfile,
} from "../types";
import { normalizeProfile } from "./normalize";

function limited(label: string, max: number) {
  return z.string({ error: `${label} must be text.` }).trim().max(max, `${label} must be ${max} characters or fewer.`);
}

const profileSchema = z.object({
  goal: limited("Goal", MASTER_SUBJECT_GOAL_MAX).optional(),
  level: z.enum(MASTER_SUBJECT_LEVELS, { error: "Level is not valid." }).optional(),
  hoursPerWeek: z
    .number({ error: "Hours per week must be a number." })
    .finite("Hours per week must be a number.")
    .min(0, `Hours per week must be between 0 and ${MASTER_SUBJECT_HOURS_MAX}.`)
    .max(MASTER_SUBJECT_HOURS_MAX, `Hours per week must be between 0 and ${MASTER_SUBJECT_HOURS_MAX}.`)
    .optional(),
  equipment: limited("Equipment", MASTER_SUBJECT_EQUIPMENT_MAX).optional(),
  constraints: limited("Constraints", MASTER_SUBJECT_CONSTRAINTS_MAX).optional(),
});

const inputSchema = z.object({
  name: limited("Name", MASTER_SUBJECT_NAME_MAX).min(1, "Name is required."),
  description: limited("Description", MASTER_SUBJECT_DESCRIPTION_MAX).optional(),
  kind: z.enum(MASTER_SUBJECT_KINDS, { error: "Kind is not valid." }).optional(),
  profile: profileSchema.optional(),
});

export interface ValidSubjectInput {
  name: string;
  description: string;
  /** Undefined when the caller did not send it. */
  kind: MasterSubjectKind | undefined;
  /** Undefined when the caller did not send it. Empty fields are dropped. */
  profile: MasterSubjectProfile | undefined;
}

export function validateSubjectInput(input: MasterSubjectInput): { ok: true; data: ValidSubjectInput } | { ok: false; error: string } {
  const parsed = inputSchema.safeParse({
    name: input?.name ?? "",
    description: input?.description ?? undefined,
    kind: input?.kind ?? undefined,
    profile: input?.profile ?? undefined,
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "The subject is not valid." };
  const { name, description, kind, profile } = parsed.data;
  return {
    ok: true,
    data: { name, description: description ?? "", kind, profile: profile ? normalizeProfile(profile) : undefined },
  };
}
