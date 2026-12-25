/** Coach Circle records and inputs. Client-safe. */
import { z } from "zod";
import type { Checkpoint } from "../types";

export const COACH_LIMITS = {
  username: 64,
  comment: 1000,
  /** Comments kept on one invitation. */
  comments: 100,
  commentsPerHour: 20,
  invitesPerDay: 10,
  /** Invitations waiting or accepted at the same time. */
  open: 10,
  /** All invitations kept, including ended ones. */
  kept: 30,
  incoming: 100,
  pendingDays: 14,
} as const;

/** The same rule as the user-data store: a name must be a safe folder name. */
export const UsernameSchema = z
  .string()
  .trim()
  .max(COACH_LIMITS.username)
  .regex(/^[A-Za-z0-9_.-]+$/, "Type the username exactly: letters, numbers, dots, dashes or underscores.")
  .refine((name) => name !== "." && name !== "..", "That is not a username.");

export const IdSchema = z.string().min(1).max(64);

export const InviteSchema = z.object({
  coach: UsernameSchema,
  pathId: IdSchema,
  shareScores: z.boolean(),
  acknowledged: z.literal(true, { message: "Tick the box to confirm you have read what the coach will see." }),
});
export type InviteInput = z.infer<typeof InviteSchema>;

export const CommentTextSchema = z
  .string()
  .max(COACH_LIMITS.comment * 2)
  // Control characters other than tab and newline are removed.
  .transform((text) => text.replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, "").trim())
  .pipe(z.string().min(1, "Write a comment first.").max(COACH_LIMITS.comment, `Keep it to ${COACH_LIMITS.comment} characters.`));

const CommentSchema = z.object({ id: IdSchema, text: z.string().max(COACH_LIMITS.comment), at: z.string() });
export type CoachComment = z.infer<typeof CommentSchema>;

/** `text` is what the coach saw, so a later rewording is no longer counted as confirmed. */
const ConfirmationSchema = z.object({ checkpointId: IdSchema, text: z.string().max(300), at: z.string() });
export type Confirmation = z.infer<typeof ConfirmationSchema>;

export const GrantSchema = z.object({
  id: IdSchema,
  coach: UsernameSchema,
  pathId: IdSchema,
  status: z.enum(["pending", "active", "ended"]),
  shareScores: z.boolean(),
  createdAt: z.string(),
  comments: z.array(CommentSchema),
  commentTimes: z.array(z.string()),
  confirmed: z.array(ConfirmationSchema),
});
export type Grant = z.infer<typeof GrantSchema>;

/** A pointer in the coach's file. It gives no access by itself. */
export const IncomingSchema = z.object({ learner: UsernameSchema, grantId: IdSchema });
export type Incoming = z.infer<typeof IncomingSchema>;

export interface CoachDoc {
  /** Invitations this person sent. The only record that gives a coach access. */
  grants: Grant[];
  incoming: Incoming[];
  inviteTimes: string[];
}

export interface SharedCheckpoint extends Checkpoint {
  confirmed: boolean;
}

export interface SharedMeasure {
  id: string;
  name: string;
  unit: string;
  better: "higher" | "lower";
  target: number | null;
  results: { date: string; value: number }[];
}

/** Everything a coach may see. Add a field here only on purpose. */
export interface SharedView {
  learner: string;
  pathId: string;
  grantId: string;
  goal: string;
  field: string;
  stageId: string;
  stages: { id: string; title: string; summary: string; checkpoints: SharedCheckpoint[] }[];
  comments: CoachComment[];
  /** null when the learner does not share results. */
  measures: SharedMeasure[] | null;
}
