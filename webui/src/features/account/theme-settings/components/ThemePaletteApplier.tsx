// src/features/account/theme-settings/components/ThemePaletteApplier.tsx
/**
 * Applies the signed-in user's saved palette on every page. Mount it once in the root layout with the
 * value from loadThemePresetId(). It renders nothing. Until it is mounted, only the Appearance page applies palettes.
 */
"use client";

import { useEffect } from "react";
import { useTheme } from "next-themes";
import { applyThemePalette } from "../lib/apply-palette";
import type { ThemePresetId } from "../lib/palettes";

export function ThemePaletteApplier({ presetId }: { presetId: ThemePresetId | null }) {
  const { resolvedTheme } = useTheme();
  const mode = resolvedTheme === "dark" ? "dark" : "light";

  useEffect(() => {
    applyThemePalette(presetId, mode);
  }, [presetId, mode]);

  return null;
}
