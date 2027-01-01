/**
 * Where v3.2 data lives on disk. The only place that builds these paths (docs/v3.2/data_storage.md).
 * Paths only: no reads or writes. Node-only.
 *
 *   <USER_DATA_DIR>/<username>/
 *     skills/<skillId>/index.json
 *     skills/<skillId>/apps/<app>.json                     work on the whole skill, or "Other"
 *     skills/<skillId>/subskills/<subskillId>/<app>.json   work on one subskill
 *     general/<app>.json                                   General mode
 *     personal/<app>.json                                  never tied to a skill
 */
import path from "node:path";
import { dataLocationFromEnv } from "../../../lib/data-dir";

export type DataPlace =
  | { area: "skill"; skillId: string; subskillId?: string | null }
  | { area: "general" }
  | { area: "personal" };

// The same username rule as user-data-store.ts, so both use the same folder.
const SAFE_USERNAME = /^[A-Za-z0-9_.-]{1,64}$/;
// Ids and app names have no dots, so they can never mean a parent folder or another file type.
const SAFE_ID = /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/;

export const isSafeId = (value: unknown): value is string => typeof value === "string" && SAFE_ID.test(value);

function safeId(value: string, what: string): string {
  if (!isSafeId(value)) throw new Error(`Invalid ${what}.`);
  return value;
}

export function userRoot(username: string): string {
  if (!SAFE_USERNAME.test(username) || username === "." || username === "..") {
    throw new Error("Invalid username for user data.");
  }
  return path.join(dataLocationFromEnv("USER_DATA_DIR", "user-data"), username);
}

export const skillsRoot = (username: string) => path.join(userRoot(username), "skills");

export const skillRoot = (username: string, skillId: string) => path.join(skillsRoot(username), safeId(skillId, "skill id"));

export const skillIndexFile = (username: string, skillId: string) => path.join(skillRoot(username, skillId), "index.json");

export const subskillRoot = (username: string, skillId: string, subskillId: string) =>
  path.join(skillRoot(username, skillId), "subskills", safeId(subskillId, "subskill id"));

/** The file one app uses in one place. */
export function appFile(username: string, place: DataPlace, app: string): string {
  const name = `${safeId(app, "app name")}.json`;
  if (place.area !== "skill") return path.join(userRoot(username), place.area, name);
  // Only null or undefined means the whole skill. An empty id is a mistake, so it is refused.
  return place.subskillId == null
    ? path.join(skillRoot(username, place.skillId), "apps", name)
    : path.join(subskillRoot(username, place.skillId, place.subskillId), name);
}
