/** Pure rules for Coach Circle. Every access decision is made here. */
import type { CareerPath, ScoreDoc } from "../../types";
import { COACH_LIMITS, GrantSchema, IncomingSchema, type CoachDoc, type Grant, type SharedView } from "../types";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

/** A message that is safe to show to the person. */
export class CoachError extends Error {}

export const NO_ACCESS = "You cannot see this path. The invitation may have ended.";

/** Records that do not parse are dropped, which denies access rather than guessing. */
export function normalizeCoachDoc(stored: unknown): CoachDoc {
  const raw = (stored ?? {}) as Record<string, unknown>;
  const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
  return {
    grants: list(raw.grants).flatMap((item) => GrantSchema.safeParse(item).data ?? []),
    incoming: list(raw.incoming).flatMap((item) => IncomingSchema.safeParse(item).data ?? []),
    inviteTimes: list(raw.inviteTimes).filter((item): item is string => typeof item === "string"),
  };
}

const within = (times: string[], now: string, span: number) => times.filter((at) => Date.parse(now) - Date.parse(at) < span);

export function isExpired(grant: Grant, now: string): boolean {
  return grant.status === "pending" && Date.parse(now) - Date.parse(grant.createdAt) >= COACH_LIMITS.pendingDays * DAY;
}

/** Waiting or accepted. */
export function isOpen(grant: Grant, now: string): boolean {
  return grant.status !== "ended" && !isExpired(grant, now);
}

export function addInvite(
  doc: CoachDoc,
  invite: { id: string; coach: string; pathId: string; shareScores: boolean },
  now: string,
): CoachDoc {
  const inviteTimes = within(doc.inviteTimes, now, DAY);
  if (inviteTimes.length >= COACH_LIMITS.invitesPerDay) throw new CoachError("You have sent many invitations today. Try again tomorrow.");
  const open = doc.grants.filter((grant) => isOpen(grant, now));
  if (open.some((grant) => grant.coach === invite.coach && grant.pathId === invite.pathId)) {
    throw new CoachError("You already invited this person to this path. It is in your list below.");
  }
  if (open.length >= COACH_LIMITS.open) throw new CoachError(`You can have ${COACH_LIMITS.open} coaches or invitations. End one first.`);
  if (doc.grants.length >= COACH_LIMITS.kept) throw new CoachError("Your list is full. Remove an ended invitation first.");
  const grant: Grant = { ...invite, status: "pending", createdAt: now, comments: [], commentTimes: [], confirmed: [] };
  return { ...doc, grants: [...doc.grants, grant], inviteTimes: [...inviteTimes, now] };
}

/** The invitation with this id, only when it is addressed to `coach` and still open. */
export function invitationFor(doc: CoachDoc, coach: string, grantId: string, now: string): Grant | null {
  return doc.grants.find((grant) => grant.id === grantId && grant.coach === coach && isOpen(grant, now)) ?? null;
}

/** THE access check: an accepted, not ended grant from this learner, to this coach, for this exact path. */
export function activeGrant(learnerDoc: CoachDoc, coach: string, pathId: string): Grant | null {
  return learnerDoc.grants.find((grant) => grant.status === "active" && grant.coach === coach && grant.pathId === pathId) ?? null;
}

export function changeGrant(doc: CoachDoc, grantId: string, change: (grant: Grant) => Grant): CoachDoc {
  return { ...doc, grants: doc.grants.map((grant) => (grant.id === grantId ? change(grant) : grant)) };
}

export function addComment(grant: Grant, comment: { id: string; text: string; at: string }): Grant {
  const recent = within(grant.commentTimes, comment.at, HOUR);
  if (recent.length >= COACH_LIMITS.commentsPerHour) throw new CoachError("That is a lot of comments in one hour. Try again later.");
  if (grant.comments.length >= COACH_LIMITS.comments) {
    throw new CoachError(`This path already has ${COACH_LIMITS.comments} comments. Ask the learner to delete some.`);
  }
  return { ...grant, comments: [...grant.comments, comment], commentTimes: [...recent, comment.at] };
}

export function setConfirmed(grant: Grant, path: CareerPath, checkpointId: string, confirmed: boolean, at: string): Grant {
  const checkpoints = path.stages.flatMap((stage) => stage.checkpoints);
  const point = checkpoints.find((item) => item.id === checkpointId);
  if (!point) throw new CoachError("This checkpoint was changed or removed. Reload the page.");
  const others = grant.confirmed.filter((item) => item.checkpointId !== checkpointId && checkpoints.some((c) => c.id === item.checkpointId));
  return { ...grant, confirmed: confirmed ? [...others, { checkpointId, text: point.text, at }] : others };
}

export function isConfirmed(grant: Grant, point: { id: string; text: string }): boolean {
  return grant.confirmed.some((item) => item.checkpointId === point.id && item.text === point.text);
}

/**
 * Builds what the coach sees, field by field. Country, hours, sources, score notes and every other
 * My Path record are left out on purpose.
 */
export function sharedView(learner: string, grant: Grant, path: CareerPath, scores: ScoreDoc | null): SharedView {
  return {
    learner,
    pathId: path.id,
    grantId: grant.id,
    goal: path.goal,
    field: path.field,
    stageId: path.stageId,
    stages: path.stages.map(({ id, title, summary, checkpoints }) => ({
      id,
      title,
      summary,
      checkpoints: checkpoints.map((point) => ({ id: point.id, text: point.text, done: point.done, confirmed: isConfirmed(grant, point) })),
    })),
    comments: grant.comments,
    measures: grant.shareScores && scores ? measuresFor(path.id, scores) : null,
  };
}

/** The latest 10 results of each measure of one path, newest first, without notes. */
export function measuresFor(pathId: string, doc: ScoreDoc): NonNullable<SharedView["measures"]> {
  return doc.metrics
    .filter((metric) => metric.pathId === pathId)
    .map(({ id, name, unit, better, target }) => ({
      id,
      name,
      unit,
      better,
      target,
      results: doc.scores
        .filter((score) => score.pathId === pathId && score.metricId === id)
        .sort((a, b) => b.date.localeCompare(a.date))
        .slice(0, 10)
        .map(({ date, value }) => ({ date, value })),
    }));
}
