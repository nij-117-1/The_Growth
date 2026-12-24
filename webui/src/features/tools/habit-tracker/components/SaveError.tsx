/** Stays on screen while the latest save has failed, so a lost check-in is never silent. */
"use client";

import { Button } from "@/components/ui/button";
import type { HabitStore } from "../hooks/useHabitStore";

export function SaveError({ store }: { store: HabitStore }) {
  if (!store.saveError) return null;
  return (
    <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl border border-destructive/50 p-3 text-sm">
      <p className="min-w-0 flex-1 text-destructive">Not saved yet. {store.saveError}</p>
      <Button type="button" variant="outline" className="h-11 md:h-8" onClick={store.retrySave}>
        Try again
      </Button>
    </div>
  );
}
