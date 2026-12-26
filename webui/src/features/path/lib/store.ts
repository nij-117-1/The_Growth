// src/features/path/lib/store.ts
/** Per-user My Path data. The username must come from validateIdentity(). */
import "server-only";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import type { DayLog, PathDoc, ScoreDoc } from "../types";
import { normalizePathDoc } from "./paths";

/** Every file My Path writes, so export and delete can cover all of them. */
export const PATH_NAMESPACES = {
  paths: "path.paths",
  scores: "path.scores",
  body: "path.body",
  today: "path.today",
  situations: "path.situations",
  known: "path.known",
  coach: "path.coach",
  mastery: "path.mastery",
} as const;

export async function readPaths(username: string): Promise<PathDoc> {
  return normalizePathDoc(await readUserData<unknown>(username, PATH_NAMESPACES.paths, null));
}

export async function updatePaths(username: string, change: (doc: PathDoc) => PathDoc): Promise<PathDoc> {
  const next = await updateUserData<unknown>(username, PATH_NAMESPACES.paths, null, (stored) =>
    normalizePathDoc(change(normalizePathDoc(stored))),
  );
  return next as PathDoc;
}

const scoreDoc = (stored: unknown): ScoreDoc => {
  const raw = (stored ?? {}) as Partial<ScoreDoc>;
  return { metrics: Array.isArray(raw.metrics) ? raw.metrics : [], scores: Array.isArray(raw.scores) ? raw.scores : [] };
};

export async function readScores(username: string): Promise<ScoreDoc> {
  return scoreDoc(await readUserData<unknown>(username, PATH_NAMESPACES.scores, null));
}

export async function updateScores(username: string, change: (doc: ScoreDoc) => ScoreDoc): Promise<ScoreDoc> {
  const next = await updateUserData<unknown>(username, PATH_NAMESPACES.scores, null, (stored) => change(scoreDoc(stored)));
  return next as ScoreDoc;
}

export async function readDayLogs(username: string): Promise<DayLog[]> {
  const stored = await readUserData<unknown>(username, PATH_NAMESPACES.body, []);
  return Array.isArray(stored) ? (stored as DayLog[]) : [];
}

export async function updateDayLogs(username: string, change: (logs: DayLog[]) => DayLog[]): Promise<DayLog[]> {
  const next = await updateUserData<unknown>(username, PATH_NAMESPACES.body, [], (stored) =>
    change(Array.isArray(stored) ? (stored as DayLog[]) : []),
  );
  return next as DayLog[];
}
