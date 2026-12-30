// src/features/learning/one-percent/types/index.ts
/**
 * Client-safe types and zod schemas for "How to Be 1%": the start form, the coach chat,
 * the plan sections, and the saved plan versions. Nothing here imports server-only code.
 */
import { z } from "zod";

/** Newest plan versions kept. Saving a new one drops the oldest when the limit is reached. */
export const MAX_VERSIONS = 20;

export const LEVELS = ["Beginner", "Intermediate", "Advanced", "Not sure"] as const;
export type Level = (typeof LEVELS)[number];

export const HOURS_OPTIONS = ["2 to 3", "5", "10 or more"] as const;
export type HoursOption = (typeof HOURS_OPTIONS)[number];

/** The words shown for a stored hours value. The stored value itself does not change. */
export function hoursLabel(hours: HoursOption): string {
  return `${hours} hours`;
}

/** The plan's sections. The ids are stable: revisions and diffs match sections by id. */
export const PLAN_SECTIONS = [
  { id: "top_practice", title: "What the top 1% do here" },
  { id: "key_skills", title: "The few skills that matter most" },
  { id: "check_yourself", title: "Where you are: five questions to check" },
  { id: "four_week_plan", title: "Your 4-week plan" },
  { id: "daily_action", title: "Your daily action (20 to 30 minutes)" },
  { id: "traps", title: "Common traps and what to stop doing" },
  { id: "progress_evidence", title: "How you will know you are progressing" },
] as const;

export type PlanSectionId = (typeof PLAN_SECTIONS)[number]["id"];
export const PLAN_SECTION_IDS = PLAN_SECTIONS.map((s) => s.id) as [PlanSectionId, ...PlanSectionId[]];

export function sectionTitle(id: PlanSectionId): string {
  return PLAN_SECTIONS.find((s) => s.id === id)?.title ?? id;
}

export const SECTION_TEXT_MAX = 4000;

export const sectionText = z
  .string()
  .trim()
  .min(1, "A section cannot be empty")
  .max(SECTION_TEXT_MAX, `Keep each section under ${SECTION_TEXT_MAX} characters`);

/** One Markdown text per section id. */
export const PlanBodySchema = z.object(
  Object.fromEntries(PLAN_SECTION_IDS.map((id) => [id, sectionText])) as { [K in PlanSectionId]: typeof sectionText },
);
export type PlanBody = z.output<typeof PlanBodySchema>;

/** The start form. Also used to edit the answers later. */
export const CoachFormSchema = z.object({
  field: z
    .string()
    .trim()
    .min(2, "Tell the coach the field you want to master")
    .max(200, "Keep the field under 200 characters"),
  current_level: z.enum(LEVELS, { error: "Choose your current level" }),
  goal: z.string().trim().max(500, "Keep the goal under 500 characters").default(""),
  hours_per_week: z.enum(HOURS_OPTIONS, { error: "Choose how many hours a week you can give" }),
  constraints: z.string().trim().max(500, "Keep this under 500 characters").default(""),
});
export type CoachForm = z.output<typeof CoachFormSchema>;

export const COACH_ROLES = ["user", "assistant", "note"] as const;

export const CoachMessageSchema = z.object({
  id: z.string().min(1),
  role: z.enum(COACH_ROLES),
  content: z.string().min(1).max(8000),
  createdAt: z.string().min(1),
});
export type CoachMessage = z.output<typeof CoachMessageSchema>;

export const PLAN_SOURCES = ["generated", "edited", "revised", "restored"] as const;
export type PlanSource = (typeof PLAN_SOURCES)[number];

export const PlanVersionSchema = z.object({
  id: z.string().min(1),
  createdAt: z.string().min(1),
  source: z.enum(PLAN_SOURCES),
  sections: PlanBodySchema,
});
export type PlanVersion = z.output<typeof PlanVersionSchema>;

/** Newest practice days kept on a path. */
export const MAX_PRACTICE_DAYS = 400;

/** A calendar day in the learner's own time zone, "YYYY-MM-DD". */
export const PracticeDaySchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

/** Failures are returned, not thrown: production hides the message of a thrown action error. */
export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };

/** A stored path. `owner` is the signed-in user and is never sent to the browser. */
export const OnePercentSessionSchema = z.object({
  id: z.string().min(1),
  owner: z.string().min(1),
  masterSubjectId: z.string().nullable(),
  title: z.string().min(1),
  form: CoachFormSchema,
  messages: z.array(CoachMessageSchema),
  coachSuggestsPlan: z.boolean(),
  /** Newest first. The first entry is the current plan. */
  versions: z.array(PlanVersionSchema),
  /** Days the learner marked the daily action as done. Paths saved earlier have none. */
  practiceDays: z.array(PracticeDaySchema).default([]),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});
export type OnePercentSession = z.output<typeof OnePercentSessionSchema>;
export type OnePercentSessionView = Omit<OnePercentSession, "owner">;

export interface SessionSummary {
  id: string;
  title: string;
  updatedAt: string;
  hasPlan: boolean;
}

export interface SessionList {
  /** The master subject the paths belong to. Null when none is chosen. */
  activeSubjectId: string | null;
  activeSubjectName: string | null;
  sessions: SessionSummary[];
}

/** Output of one coach turn. */
export const CoachReplyOutputSchema = z.object({
  reply: z.string().trim().min(1).max(4000),
  ready_for_plan: z.boolean(),
});
export type CoachReply = z.output<typeof CoachReplyOutputSchema>;

/** Output of a revision: a one-sentence summary and only the sections that change. */
export const RevisionOutputSchema = z.object({
  summary: z.string().trim().min(1).max(600),
  changes: z
    .array(z.object({ id: z.enum(PLAN_SECTION_IDS), body: sectionText }))
    .max(PLAN_SECTION_IDS.length),
});

/** A proposed revision. Nothing is saved until the learner accepts parts of it. */
export interface RevisionProposal {
  summary: string;
  changes: Partial<PlanBody>;
}

export const MessageInputSchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, "Write a message first")
    .max(2000, "Keep the message under 2000 characters"),
});

export const RevisionRequestSchema = z.object({
  request: z
    .string()
    .trim()
    .min(3, "Say what you want changed")
    .max(500, "Keep the request under 500 characters"),
});

/** Partial section changes sent when the learner keeps edits or accepts revisions. */
export const PlanChangesSchema = PlanBodySchema.partial();
