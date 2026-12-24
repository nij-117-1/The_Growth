// src/features/practice/practice-log/lib/sessions.ts
/** Pure normalising and validation of saved sessions and form input. No server imports. */
import { isValidDay } from "./dates";
import {
  LIMITS,
  PRACTICE_TYPES,
  type PracticeDebrief,
  type PracticeSession,
  type PracticeSessionInput,
  type PracticeType,
} from "../types";

function text(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function intIn(value: unknown, min: number, max: number): number | null {
  const n = typeof value === "number" ? value : typeof value === "string" && value.trim() !== "" ? Number(value) : NaN;
  if (!Number.isFinite(n)) return null;
  const r = Math.round(n);
  return r < min || r > max ? null : r;
}

function isType(value: unknown): value is PracticeType {
  return typeof value === "string" && (PRACTICE_TYPES as readonly string[]).includes(value);
}

function normalizeDebrief(raw: unknown): PracticeDebrief | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const r = raw as Record<string, unknown>;
  const reflection = text(r.reflection, 1200);
  const keep = text(r.keep, 600);
  const adjust = text(r.adjust, 600);
  if (!reflection && !keep && !adjust) return undefined;
  return { reflection, keep, adjust, generatedAt: text(r.generatedAt, 40) };
}

/** Reads one stored record. Returns null when it is unusable. */
export function normalizeSession(raw: unknown): PracticeSession | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const id = text(r.id, 80);
  if (!id || !isValidDay(r.date)) return null;
  const minutes = intIn(r.minutes, 1, LIMITS.minutesMax);
  if (minutes === null) return null;
  const now = new Date(0).toISOString();
  const session: PracticeSession = {
    id,
    date: r.date,
    subject: text(r.subject, LIMITS.subject),
    minutes,
    focus: text(r.focus, LIMITS.focus),
    type: isType(r.type) ? r.type : "drill",
    effort: intIn(r.effort, 1, 10) ?? 5,
    feel: intIn(r.feel, 1, 5) ?? 3,
    notes: text(r.notes, LIMITS.notes),
    createdAt: text(r.createdAt, 40) || now,
    updatedAt: text(r.updatedAt, 40) || now,
  };
  const tag = text(r.masterSubjectId, 80);
  if (tag) session.masterSubjectId = tag;
  const next = text(r.next, LIMITS.focus);
  if (next) session.next = next;
  const debrief = normalizeDebrief(r.debrief);
  if (debrief) session.debrief = debrief;
  return session;
}

export function normalizeSessions(raw: unknown): PracticeSession[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((item) => {
    const s = normalizeSession(item);
    return s ? [s] : [];
  });
}

/** Newest day first, then newest created. */
export function sortNewestFirst(sessions: readonly PracticeSession[]): PracticeSession[] {
  return [...sessions].sort((a, b) => (a.date === b.date ? b.createdAt.localeCompare(a.createdAt) : b.date.localeCompare(a.date)));
}

export type ValidatedInput = { ok: true; value: PracticeSessionInput } | { ok: false; error: string };

/** Checks form input. `today` is the latest day allowed (a day in the future is rejected). */
export function validateSessionInput(raw: unknown, today: string): ValidatedInput {
  if (!raw || typeof raw !== "object") return { ok: false, error: "The session is missing." };
  const r = raw as Record<string, unknown>;
  if (!isValidDay(r.date)) return { ok: false, error: "Choose a valid date." };
  if (r.date > today) return { ok: false, error: "The date cannot be in the future." };
  const minutes = intIn(r.minutes, 1, LIMITS.minutesMax);
  if (minutes === null) return { ok: false, error: `Minutes must be a whole number from 1 to ${LIMITS.minutesMax}.` };
  const effort = intIn(r.effort, 1, 10);
  if (effort === null) return { ok: false, error: "Effort must be from 1 to 10." };
  const feel = intIn(r.feel, 1, 5);
  if (feel === null) return { ok: false, error: "Feel must be from 1 to 5." };
  if (!isType(r.type)) return { ok: false, error: "Choose a session type." };
  const subject = text(r.subject, LIMITS.subject);
  if (!subject) return { ok: false, error: "Name the skill you practised." };
  const id = text(r.id, 80);
  return {
    ok: true,
    value: {
      ...(id ? { id } : {}),
      date: r.date,
      subject,
      minutes,
      focus: text(r.focus, LIMITS.focus),
      type: r.type,
      effort,
      feel,
      notes: text(r.notes, LIMITS.notes),
      next: text(r.next, LIMITS.focus),
    },
  };
}

export interface CarryOver {
  text: string;
  date: string;
  /** True when the text is the AI debrief's suggestion, not the learner's own note. */
  fromAi: boolean;
}

/**
 * What to work on now: the newest session (of a list sorted newest first) that left a "next time"
 * note or has an AI debrief suggestion. The learner's own note wins over the AI one.
 */
export function carryOver(sessions: readonly PracticeSession[]): CarryOver | null {
  for (const s of sessions) {
    if (s.next) return { text: s.next, date: s.date, fromAi: false };
    if (s.debrief?.adjust) return { text: s.debrief.adjust, date: s.date, fromAi: true };
  }
  return null;
}
