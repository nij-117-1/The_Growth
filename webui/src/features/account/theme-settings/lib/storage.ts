// src/features/account/theme-settings/lib/storage.ts
/**
 * Server-only read and write of the signed-in user's colour palette choice. Stored per user through
 * user-data-store, so the choice follows the account and not the browser. Light, dark, or system
 * mode stays in next-themes (a browser-level preference, as in the RN app's "saved on this device").
 */
import "server-only";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { readUserData, writeUserData } from "@/features/user-data/lib/user-data-store";
import { isThemePresetId, type ThemePresetId } from "./palettes";

const NAMESPACE = "theme-settings";

export async function loadThemePresetId(): Promise<ThemePresetId | null> {
  const identity = await validateIdentity();
  const saved = await readUserData<{ presetId?: unknown }>(identity.username, NAMESPACE, {});
  return isThemePresetId(saved.presetId) ? saved.presetId : null;
}

export async function saveThemePresetId(presetId: ThemePresetId): Promise<void> {
  const identity = await validateIdentity();
  await writeUserData(identity.username, NAMESPACE, { presetId });
}
