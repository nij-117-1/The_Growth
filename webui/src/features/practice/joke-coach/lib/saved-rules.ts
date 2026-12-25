// src/features/practice/joke-coach/lib/saved-rules.ts
/**
 * Pure parsing for the saved jokes file. No I/O and no server-only import, so it runs in plain Node.
 * saved-db.ts calls it inside the file lock.
 */
import { UserFacingError } from "../../../../lib/action-result";
import type { SavedJoke } from "../types";

/**
 * Parses the stored file text. Blank gives []. Damaged or wrong-shaped text throws a message the
 * user can read, so a later write never replaces it.
 */
export function parseSavedJokesFile(data: string): SavedJoke[] {
  if (data.trim() === "") return [];

  let parsed: unknown;
  try {
    parsed = JSON.parse(data);
  } catch {
    throw new UserFacingError("Saved jokes storage is damaged. Nothing was changed.");
  }
  if (parsed && typeof parsed === "object" && Array.isArray((parsed as { jokes?: unknown }).jokes)) {
    return (parsed as { jokes: SavedJoke[] }).jokes;
  }
  throw new UserFacingError("Saved jokes storage has an unexpected shape. Nothing was changed.");
}
