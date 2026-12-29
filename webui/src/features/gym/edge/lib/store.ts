// src/features/gym/edge/lib/store.ts
/** Per-user lines. The username must come from validateIdentity(). */
import "server-only";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import type { Line } from "./ladder";

const NAMESPACE = "gym.edge";

export function readLines(username: string): Promise<Line[]> {
  return readUserData<Line[]>(username, NAMESPACE, []);
}

export function updateLines(username: string, change: (lines: Line[]) => Line[]): Promise<Line[]> {
  return updateUserData<Line[]>(username, NAMESPACE, [], change);
}
