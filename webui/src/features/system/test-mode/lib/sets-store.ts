/**
 * Saved MCQ sets, server-only. The answer key lives here, so a finished set is graded on the server.
 * One user-data namespace ("mcq-sets"). Finishing is a conditional write: a set is recorded once.
 */
import "server-only";
import { randomUUID } from "node:crypto";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import type { Difficulty } from "../../../activity-log/types";
import type { Mode, Stage } from "../../subskills/lib/stage";
import type { ExtraTime } from "./time";

const NAMESPACE = "mcq-sets";
export const MAX_SAVED_SETS = 50;

export interface StoredQuestion {
  question_text: string;
  options: { A: string; B: string; C: string; D: string };
  correct_answer: string;
  explanation: string;
  hint: string;
}

export interface StoredResult {
  percent: number;
  count: number;
  rightCount: number;
  helped: boolean;
  late: boolean;
  xpTotal: number;
  xpWork: number;
  xpBonus: number;
  band: "tried" | "partly" | "good";
  previous: { percent: number; day: string; stage: string; mode: string } | null;
  warnings: string[];
  /** ISO time it was finished, and its day (YYYY-MM-DD). Kept so a failed save can be repeated. */
  at: string;
  day: string;
}

export interface StoredSet {
  id: string;
  createdAt: string;
  mode: Mode;
  difficulty: Difficulty;
  extraPercent: ExtraTime;
  /** Test only. */
  startedAt: string | null;
  deadline: string | null;
  timeLimitSeconds: number | null;
  /** The skill, and the subskill when one was chosen. Null when the topic is free. */
  skill: { id: string; subId: string | null } | null;
  /** The subskill's stage when the set was made. */
  stage: Stage | null;
  questions: StoredQuestion[];
  status: "open" | "recorded";
  result: StoredResult | null;
  /** Effects that still need to be applied, for a retry after a failed save. */
  pending: { log: boolean; stage: boolean };
}

type Namespace = { sets: StoredSet[] };

const empty = (): Namespace => ({ sets: [] });

function asNamespace(value: unknown): Namespace {
  if (!value || typeof value !== "object" || !Array.isArray((value as Namespace).sets)) return empty();
  return value as Namespace;
}

export async function readSet(username: string, id: string): Promise<StoredSet | null> {
  const stored = asNamespace(await readUserData<unknown>(username, NAMESPACE, empty()));
  return stored.sets.find((s) => s.id === id) ?? null;
}

export async function createSet(
  username: string,
  input: Omit<StoredSet, "id" | "createdAt" | "status" | "result" | "pending">,
): Promise<StoredSet> {
  const set: StoredSet = {
    ...input,
    id: randomUUID(),
    createdAt: new Date().toISOString(),
    status: "open",
    result: null,
    pending: { log: false, stage: false },
  };
  await updateUserData<unknown>(username, NAMESPACE, empty(), (stored) => {
    const ns = asNamespace(stored);
    // Keep every open set, and the newest recorded ones up to the limit.
    const open = ns.sets.filter((s) => s.status === "open");
    const recorded = ns.sets.filter((s) => s.status === "recorded").slice(-MAX_SAVED_SETS);
    return { sets: [...recorded, ...open, set].slice(-(MAX_SAVED_SETS * 2)) };
  });
  return set;
}

/** Adds questions to an open practice set. Returns the full set, or null when it cannot be extended. */
export async function extendSet(username: string, id: string, questions: StoredQuestion[]): Promise<StoredSet | null> {
  const box: { value: StoredSet | null } = { value: null };
  await updateUserData<unknown>(username, NAMESPACE, empty(), (stored) => {
    const ns = asNamespace(stored);
    const sets = ns.sets.map((s) => {
      if (s.id !== id || s.status !== "open" || s.mode !== "practice") return s;
      const next = { ...s, questions: [...s.questions, ...questions] };
      box.value = next;
      return next;
    });
    return { sets };
  });
  return box.value;
}

/**
 * Records the result once. `build` runs on the open set and returns the result. If the set is already
 * recorded, nothing changes and the stored set comes back with `alreadyRecorded: true`.
 */
export async function recordOnce(
  username: string,
  id: string,
  build: (set: StoredSet) => StoredResult & { pending: StoredSet["pending"] },
): Promise<{ set: StoredSet; alreadyRecorded: boolean } | null> {
  const box: { value: { set: StoredSet; alreadyRecorded: boolean } | null } = { value: null };
  await updateUserData<unknown>(username, NAMESPACE, empty(), (stored) => {
    const ns = asNamespace(stored);
    const sets = ns.sets.map((s) => {
      if (s.id !== id) return s;
      if (s.status === "recorded") {
        box.value = { set: s, alreadyRecorded: true };
        return s;
      }
      const { pending, ...result } = build(s);
      const next: StoredSet = { ...s, status: "recorded", result, pending };
      box.value = { set: next, alreadyRecorded: false };
      return next;
    });
    return { sets };
  });
  return box.value;
}

/** Updates which effects are still pending (the log, the stage). */
export async function setPending(username: string, id: string, pending: StoredSet["pending"]): Promise<void> {
  await updateUserData<unknown>(username, NAMESPACE, empty(), (stored) => {
    const ns = asNamespace(stored);
    return { sets: ns.sets.map((s) => (s.id === id ? { ...s, pending } : s)) };
  });
}
