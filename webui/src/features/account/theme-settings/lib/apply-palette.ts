// src/features/account/theme-settings/lib/apply-palette.ts
/**
 * Applies a colour preset to the document by setting CSS custom properties on <html>. Browser only.
 * With no saved preset the inline properties are removed, so the default webui theme in globals.css
 * is used unchanged.
 */
import { buildThemeColors, type ThemePresetId } from "./palettes";
import type { ThemeMode } from "./colors";

const PROPERTY_NAMES = [
  "--background",
  "--foreground",
  "--card",
  "--primary",
  "--primary-foreground",
  "--muted",
  "--muted-foreground",
  "--accent",
  "--border",
  "--ring",
  "--destructive",
] as const;

export function applyThemePalette(presetId: ThemePresetId | null, mode: ThemeMode): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;

  if (!presetId) {
    for (const name of PROPERTY_NAMES) root.style.removeProperty(name);
    return;
  }

  const colors = buildThemeColors(presetId, mode);
  const values: Record<(typeof PROPERTY_NAMES)[number], string> = {
    "--background": colors.background,
    "--foreground": colors.foreground,
    "--card": colors.card,
    "--primary": colors.primary,
    "--primary-foreground": colors.primaryForeground,
    "--muted": colors.muted,
    "--muted-foreground": colors.mutedForeground,
    "--accent": colors.accent,
    "--border": colors.border,
    "--ring": colors.ring,
    "--destructive": colors.destructive,
  };
  for (const name of PROPERTY_NAMES) root.style.setProperty(name, values[name]);
}
