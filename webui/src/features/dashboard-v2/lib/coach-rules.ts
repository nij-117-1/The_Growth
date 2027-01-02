/**
 * The skill coach on a v2 skill page: what it saves, what the model returns, and how an approved
 * change is applied. Stored as skills/<id>/apps/coach.json. Pure.
 *
 * The coach only proposes. Nothing about the skill changes until the person presses Apply.
 */
import { z } from "zod";
import { finalSubskillId, SUBSKILL_LEVELS, type SkillIndex, type SubskillLevel } from "@/features/user-data/lib/skill-index";
import { cleanSubskillName, withArchived, withLevel, withNewSubskill, withRenamed } from "./subskill-edit";

export const COACH_TEXT_MAX = 2000;
/** Messages kept on disk, and how many of them the model sees. */
export const COACH_KEEP = 80;
export const COACH_HISTORY = 14;
const CHANGES_MAX = 10;

export const LEVEL_LABEL: Record<SubskillLevel, string> = { easy: "Easy", normal: "Normal", hard: "Hard", expert: "Expert" };

export type CoachChange =
  | { action: "add"; name: string; level: SubskillLevel | null }
  | { action: "rename"; subskillId: string; from: string; name: string }
  | { action: "archive" | "restore"; subskillId: string; from: string }
  | { action: "level"; subskillId: string; from: string; level: SubskillLevel };

export type CoachProposal = CoachChange & { id: string; reason: string; status: "pending" | "applied" | "dismissed" };

export interface CoachMessage {
  id: string;
  role: "user" | "coach";
  text: string;
  at: string;
  proposals: CoachProposal[];
}

export interface CoachData {
  on: boolean;
  messages: CoachMessage[];
}

const proposalSchema = z.object({
  id: z.string(),
  reason: z.string().default(""),
  status: z.enum(["pending", "applied", "dismissed"]),
  action: z.enum(["add", "rename", "archive", "restore", "level"]),
  subskillId: z.string().optional(),
  from: z.string().optional(),
  name: z.string().optional(),
  level: z.enum(SUBSKILL_LEVELS).nullable().optional(),
});

const messageSchema = z.object({
  id: z.string(),
  role: z.enum(["user", "coach"]),
  text: z.string(),
  at: z.string(),
  proposals: z.array(proposalSchema).default([]),
});

/** A usable copy of whatever is on disk. A message that cannot be read is left out. */
export function normalizeCoach(raw: unknown): CoachData {
  const value = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const messages = (Array.isArray(value.messages) ? value.messages : []).flatMap((item) => {
    const parsed = messageSchema.safeParse(item);
    return parsed.success ? [parsed.data as CoachMessage] : [];
  });
  return { on: value.on === true, messages };
}

/** The reply the model must give. In each change the reason is written before the level. */
export const coachOutput = z.object({
  reply: z.string().min(1).max(4000),
  changes: z
    .array(
      z.object({
        action: z.enum(["add", "rename", "archive", "restore", "level"]),
        subskill: z.string().max(10).default("").describe('The reference such as "S2". Empty for add.'),
        name: z.string().max(200).default("").describe("The new name, for add and rename only."),
        reason: z.string().max(400).default(""),
        level: z.enum(["", ...SUBSKILL_LEVELS]).default("").describe("For level, and optionally for add."),
      }),
    )
    .max(20)
    .default([]),
});

export type CoachOutput = z.output<typeof coachOutput>;

/** The subskills the coach can talk about, each with a short reference the model can repeat. */
export const coachRefs = (skill: Pick<SkillIndex, "subskills">) =>
  skill.subskills.filter((item) => !item.mergedInto).map((item, index) => ({ ref: `S${index + 1}`, item }));

/** The model's changes as proposals. A change that cannot be made on this skill is dropped. */
export function toProposals(changes: CoachOutput["changes"], skill: SkillIndex, newId: () => string): CoachProposal[] {
  const byRef = new Map(coachRefs(skill).map(({ ref, item }) => [ref, item]));
  const proposals: CoachProposal[] = [];
  for (const change of changes) {
    const item = byRef.get(change.subskill.trim().toUpperCase());
    const name = cleanSubskillName(change.name);
    const level = change.level === "" ? null : change.level;
    let next: CoachChange | null = null;
    if (change.action === "add") {
      if (name && !skill.subskills.some((other) => !other.archived && other.name.toLowerCase() === name.toLowerCase())) {
        next = { action: "add", name, level };
      }
    } else if (item) {
      const target = { subskillId: item.id, from: item.name };
      if (change.action === "rename" && !item.archived && name && name !== item.name) next = { action: "rename", ...target, name };
      if (change.action === "archive" && !item.archived) next = { action: "archive", ...target };
      if (change.action === "restore" && item.archived) next = { action: "restore", ...target };
      if (change.action === "level" && !item.archived && level && level !== item.stage) next = { action: "level", ...target, level };
    }
    if (next) proposals.push({ ...next, id: newId(), reason: change.reason.trim(), status: "pending" });
    if (proposals.length === CHANGES_MAX) break;
  }
  return proposals;
}

/** The skill with one approved change. Throws a readable error when it no longer fits. */
export function applyChange(skill: SkillIndex, change: CoachChange, newId: string): SkillIndex {
  if (change.action === "add") {
    const added = withNewSubskill(skill, change.name, newId);
    return change.level ? withLevel(added, newId, change.level, "coach") : added;
  }
  if (finalSubskillId(skill, change.subskillId) !== change.subskillId) throw new Error("That subskill has changed since.");
  if (change.action === "rename") return withRenamed(skill, change.subskillId, change.name);
  if (change.action === "level") return withLevel(skill, change.subskillId, change.level, "coach");
  return withArchived(skill, change.subskillId, change.action === "archive");
}

/** One line that says what a change does. */
export function describeChange(change: CoachChange): string {
  if (change.action === "add") return `Add "${change.name}"${change.level ? ` at ${LEVEL_LABEL[change.level]}` : ""}`;
  if (change.action === "rename") return `Rename "${change.from}" to "${change.name}"`;
  if (change.action === "level") return `Set "${change.from}" to ${LEVEL_LABEL[change.level]}`;
  return change.action === "archive" ? `Archive "${change.from}"` : `Bring back "${change.from}"`;
}
