/** Level and goal on the Linguistic hub. Opens by itself until a level is set. */
"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { saveLearningAction } from "../actions";
import type { LanguageProfile, Level } from "../types";
import { LearningFields } from "./LearningFields";

export function LearningSettings({ profile }: { profile: LanguageProfile }) {
  const router = useRouter();
  const [open, setOpen] = useState(!profile.level);
  const [level, setLevel] = useState<Level>(profile.level ?? "A1");
  const [goal, setGoal] = useState(profile.goal ?? "");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  if (!open) {
    return (
      <div className="flex items-center gap-3 rounded-lg border bg-card px-3 py-1">
        <p className="min-w-0 flex-1 break-words text-sm">
          Level <span className="font-semibold">{profile.level}</span>
          {profile.goal && <span className="text-muted-foreground"> · {profile.goal}</span>}
        </p>
        <Button type="button" variant="ghost" size="sm" className="h-11 md:h-8" onClick={() => setOpen(true)}>
          Edit<span className="sr-only"> level and goal</span>
        </Button>
      </div>
    );
  }

  function save() {
    setError(null);
    startTransition(async () => {
      try {
        const result = await saveLearningAction({ id: profile.id, level, goal });
        if (!result.ok) return setError(result.error);
        setOpen(false);
        router.refresh();
      } catch {
        setError("Could not save. Try again.");
      }
    });
  }

  return (
    <form
      className="space-y-3 rounded-lg border bg-card p-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (!isPending) save();
      }}
    >
      <p className="text-sm font-semibold">Tell us your level, so every tool is pitched right</p>
      <LearningFields level={level} goal={goal} disabled={isPending} onLevelChange={setLevel} onGoalChange={setGoal} />
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" className="h-11 md:h-9" disabled={isPending}>
        {isPending ? "Saving…" : "Save"}
      </Button>
    </form>
  );
}
