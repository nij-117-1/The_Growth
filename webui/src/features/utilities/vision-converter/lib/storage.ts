// src/features/utilities/vision-converter/lib/storage.ts
/**
 * Server-only reads and writes of the signed-in user's last Vision Converter result. Keyed by
 * username through user-data-store, so each user gets their own saved Markdown.
 */
import "server-only";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { readUserData, writeUserData } from "@/features/user-data/lib/user-data-store";
import { EMPTY_VISION_STATE, parseSavedState, VISION_NAMESPACE, type SavedVisionState } from "./persistence";

export async function loadSavedVision(): Promise<SavedVisionState> {
  const identity = await validateIdentity();
  const saved = await readUserData<unknown>(identity.username, VISION_NAMESPACE, EMPTY_VISION_STATE);
  return parseSavedState(saved);
}

export async function saveVision(state: SavedVisionState): Promise<void> {
  const identity = await validateIdentity();
  await writeUserData(identity.username, VISION_NAMESPACE, state);
}
