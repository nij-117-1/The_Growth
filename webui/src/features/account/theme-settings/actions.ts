// src/features/account/theme-settings/actions.ts
/**
 * Server action that saves the signed-in user's colour palette. Returns { ok, data } | { ok: false, error }.
 */
"use server";

import { isThemePresetId, type ThemePresetId } from "./lib/palettes";
import { saveThemePresetId } from "./lib/storage";

export async function saveThemePresetAction(
  presetId: string,
): Promise<{ ok: true; data: { presetId: ThemePresetId } } | { ok: false; error: string }> {
  if (!isThemePresetId(presetId)) return { ok: false, error: "Unknown colour theme." };
  try {
    await saveThemePresetId(presetId);
    return { ok: true, data: { presetId } };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Could not save the colour theme." };
  }
}
