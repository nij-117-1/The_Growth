// src/features/account/theme-settings/components/pages/ThemeSettingsPage.tsx
/**
 * Appearance settings: light, dark, or system mode, and a colour preset picker (from the RN app's
 * AppearanceSettings). Mode is stored by next-themes on this device. The chosen palette is saved to
 * the user's account and applied straight away.
 */
"use client";

import { useEffect, useState, useTransition } from "react";
import { useTheme } from "next-themes";
import { Check, Monitor, Moon, Sun } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { saveThemePresetAction } from "../../actions";
import { applyThemePalette } from "../../lib/apply-palette";
import type { ThemeMode } from "../../lib/colors";
import { DEFAULT_PRESET_ID, THEME_PRESETS, type ThemePreset, type ThemePresetId } from "../../lib/palettes";

const MODE_OPTIONS = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
] as const;

interface ThemeSettingsPageProps {
  /** The palette saved on the account, or null to use the default webui theme. */
  initialPresetId: ThemePresetId | null;
}

export function ThemeSettingsPage({ initialPresetId }: ThemeSettingsPageProps) {
  const { theme, setTheme, resolvedTheme } = useTheme();
  const [presetId, setPresetId] = useState<ThemePresetId | null>(initialPresetId);
  const [mounted, setMounted] = useState(false);
  const [, startSave] = useTransition();

  useEffect(() => {
    // Theme values only exist in the browser, so the controls render their selected state after mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
  }, []);

  const mode: ThemeMode = resolvedTheme === "dark" ? "dark" : "light";
  const selectedId = presetId ?? DEFAULT_PRESET_ID;

  useEffect(() => {
    applyThemePalette(presetId, mode);
  }, [presetId, mode]);

  function choosePreset(id: ThemePresetId) {
    setPresetId(id);
    startSave(async () => {
      const response = await saveThemePresetAction(id);
      if (!response.ok) toast.error(response.error);
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Appearance</CardTitle>
        <CardDescription>Choose a colour theme and light or dark mode.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <section aria-labelledby="mode-heading" className="space-y-2">
          <div className="space-y-0.5">
            <h2 id="mode-heading" className="text-sm font-medium">Mode</h2>
            <p className="text-xs text-muted-foreground">Mode is saved on this device.</p>
          </div>
          <div role="group" aria-label="Mode" className="grid grid-cols-3 gap-2">
            {MODE_OPTIONS.map((option) => {
              const selected = mounted && theme === option.value;
              const Icon = option.icon;
              return (
                <Button
                  key={option.value}
                  type="button"
                  variant={selected ? "default" : "outline"}
                  aria-pressed={selected}
                  onClick={() => setTheme(option.value)}
                  className="gap-2"
                >
                  <Icon className="h-4 w-4" />
                  {option.label}
                </Button>
              );
            })}
          </div>
        </section>

        <section aria-labelledby="palette-heading" className="space-y-2">
          <div className="space-y-0.5">
            <h2 id="palette-heading" className="text-sm font-medium">Colour theme</h2>
            <p className="text-xs text-muted-foreground">Saved to your account.</p>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {THEME_PRESETS.map((preset) => (
              <PresetCard
                key={preset.id}
                preset={preset}
                mode={mode}
                selected={preset.id === selectedId}
                onSelect={() => choosePreset(preset.id)}
              />
            ))}
          </div>
        </section>
      </CardContent>
    </Card>
  );
}

interface PresetCardProps {
  preset: ThemePreset;
  mode: ThemeMode;
  selected: boolean;
  onSelect: () => void;
}

function PresetCard({ preset, mode, selected, onSelect }: PresetCardProps) {
  const surfaces = preset[mode];

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      aria-label={`${preset.name} theme`}
      className={cn(
        "flex w-full flex-col gap-2 rounded-xl border p-4 text-left transition-colors hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        selected ? "border-2 border-primary" : "border-border",
      )}
      style={{ backgroundColor: surfaces.background }}
    >
      <span className="flex items-center gap-2">
        <span className="h-6 w-6 rounded-full" style={{ backgroundColor: surfaces.primary }} aria-hidden />
        <span className="h-6 w-6 rounded-full" style={{ backgroundColor: surfaces.hero }} aria-hidden />
        <span
          className="h-6 w-6 rounded-full border"
          style={{ backgroundColor: surfaces.card, borderColor: surfaces.border }}
          aria-hidden
        />
        {selected && (
          <span
            className="ml-auto flex h-5 w-5 items-center justify-center rounded-full"
            style={{ backgroundColor: surfaces.primary, color: "#FFFFFF" }}
            aria-hidden
          >
            <Check className="h-3 w-3" />
          </span>
        )}
      </span>
      <span className="text-sm font-semibold" style={{ color: mode === "dark" ? "#F1F5F9" : "#0F172A" }}>
        {preset.name}
      </span>
      <span className="text-xs" style={{ color: mode === "dark" ? "#94A3B8" : "#475569" }}>
        {preset.description}
      </span>
    </button>
  );
}
