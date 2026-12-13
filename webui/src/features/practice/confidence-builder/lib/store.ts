// src/features/practice/confidence-builder/lib/store.ts
// Per-user storage on the server for the saved task sets and the practice log (history and the round in progress).
// Each change reads the latest value inside updateUserData, so concurrent saves do not drop each other's changes.
import "server-only";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import { CONFIDENCE_DEFAULTS } from "../options";
import type { ConfidenceLog, ConfidenceSet } from "../types";
import { toConfidenceLog, toConfidenceSet } from "./normalise";
import { EMPTY_LOG } from "./log";

export const LOG_NAMESPACE = "confidence-builder.log";
export const SETS_NAMESPACE = "confidence-builder.sets";

function setsFrom(raw: unknown): ConfidenceSet[] {
  const items = Array.isArray(raw) ? raw : [];
  return items.flatMap((item) => {
    const set = toConfidenceSet(item, CONFIDENCE_DEFAULTS);
    return set ? [set] : [];
  });
}

export async function loadLog(username: string): Promise<ConfidenceLog> {
  return toConfidenceLog(await readUserData<unknown>(username, LOG_NAMESPACE, EMPTY_LOG));
}

export async function changeLog(
  username: string,
  change: (log: ConfidenceLog) => ConfidenceLog,
): Promise<ConfidenceLog> {
  const raw = await updateUserData<unknown>(username, LOG_NAMESPACE, EMPTY_LOG, (current) => change(toConfidenceLog(current)));
  return toConfidenceLog(raw);
}

export async function loadSets(username: string): Promise<ConfidenceSet[]> {
  return setsFrom(await readUserData<unknown>(username, SETS_NAMESPACE, []));
}

export async function changeSets(
  username: string,
  change: (sets: ConfidenceSet[]) => ConfidenceSet[],
): Promise<ConfidenceSet[]> {
  const raw = await updateUserData<unknown>(username, SETS_NAMESPACE, [], (current) => change(setsFrom(current)));
  return setsFrom(raw);
}
