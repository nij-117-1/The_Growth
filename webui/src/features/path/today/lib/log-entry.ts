/** Pure rules for counting a finished My Path session in the practice log. */
import { createHash } from "node:crypto";
import { LIMITS, type PracticeSession } from "../../../practice/practice-log/types";
import type { Phase } from "./content";

export interface FinishedSession {
  pathId: string;
  checkpointId: string;
  /** YYYY-MM-DD */
  date: string;
  minutes: number;
}

export type LogOutcome = "added" | "already" | "full" | "no-subject" | "failed" | "removed" | "kept";

const TYPE: Record<Phase, PracticeSession["type"]> = { learn: "study", practise: "drill", check: "review" };

/** The same session always gets the same id, so marking it twice cannot count twice. Under 80 characters. */
export function logEntryId(session: Omit<FinishedSession, "minutes">): string {
  const key = [session.pathId, session.checkpointId, session.date].join("|");
  return `path-${createHash("sha256").update(key).digest("hex").slice(0, 32)}`;
}

/**
 * Adds the finished session. Nothing is added when it is already there, or when the person logged
 * the same checkpoint by hand that day. Returns the same list when nothing changes.
 */
export function addLogEntry(
  list: PracticeSession[],
  session: FinishedSession & { topic: string; phase: Phase },
  now: string,
): { list: PracticeSession[]; outcome: "added" | "already" | "full" } {
  const id = logEntryId(session);
  const subject = session.topic.trim().slice(0, LIMITS.subject).trim();
  const same = subject.toLowerCase();
  if (list.some((item) => item.id === id || (item.date === session.date && item.subject.toLowerCase() === same))) {
    return { list, outcome: "already" };
  }
  if (list.length >= LIMITS.maxSessionsPerSubject) return { list, outcome: "full" };
  const entry: PracticeSession = {
    id,
    date: session.date,
    subject,
    minutes: session.minutes,
    focus: session.topic.trim().slice(0, LIMITS.focus),
    type: TYPE[session.phase],
    // The log needs both. These are its middle defaults, and the note says they were not rated.
    effort: 5,
    feel: 3,
    notes: "Added from My Path. Effort and feel were not rated.",
    createdAt: now,
    updatedAt: now,
  };
  return { list: [...list, entry], outcome: "added" };
}

/** Takes back an automatic entry. One the person has since edited is theirs, so it stays. */
export function removeLogEntry(
  list: PracticeSession[],
  session: Omit<FinishedSession, "minutes">,
): { list: PracticeSession[]; outcome: "removed" | "kept" } {
  const id = logEntryId(session);
  const found = list.find((item) => item.id === id);
  if (!found || found.updatedAt !== found.createdAt) return { list, outcome: "kept" };
  return { list: list.filter((item) => item !== found), outcome: "removed" };
}
