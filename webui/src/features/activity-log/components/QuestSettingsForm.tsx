"use client";

import { useOptimistic, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { setQuestSettingAction } from "../actions";
import type { QuestSettings } from "../types";

const ROWS = [
  {
    key: "system",
    title: "Quest system",
    detail: "Levels, XP, area stats and daily quests, counted from your activity log. Switching it off keeps your history.",
  },
  {
    key: "ui",
    title: "Quest interface",
    detail: "A game-like look for the whole app, with glowing panels. Works in light and dark, and looks best in dark.",
  },
] as const;

export function QuestSettingsForm({ settings }: { settings: QuestSettings }) {
  const [pending, startTransition] = useTransition();
  const [shown, show] = useOptimistic(settings, (current, change: Partial<QuestSettings>) => ({ ...current, ...change }));
  const router = useRouter();

  function set(key: keyof QuestSettings, on: boolean) {
    startTransition(async () => {
      show({ [key]: on });
      try {
        await setQuestSettingAction(key, on);
        // Refresh the server data so the Quest tab mark in settings updates without leaving the page.
        router.refresh();
      } catch {
        toast.error("Could not save. Try again.");
      }
    });
  }

  return (
    <ul className="divide-y divide-border rounded-xl border border-border bg-card px-4 sm:px-5">
      {ROWS.map((row) => {
        const locked = row.key === "ui" && !shown.system;
        return (
          <li key={row.key}>
            <label className="flex min-h-11 items-center justify-between gap-4 py-4">
              <span className="min-w-0">
                <span className="block font-semibold">{row.title}</span>
                <span id={`quest-${row.key}-detail`} className="block text-sm text-muted-foreground">
                  {row.detail}
                  {locked && " Turn on the Quest system first."}
                </span>
              </span>
              <Switch
                checked={shown[row.key] && !locked}
                disabled={pending || locked}
                onCheckedChange={(on) => set(row.key, on)}
                aria-label={row.title}
                aria-describedby={`quest-${row.key}-detail`}
              />
            </label>
          </li>
        );
      })}
    </ul>
  );
}
