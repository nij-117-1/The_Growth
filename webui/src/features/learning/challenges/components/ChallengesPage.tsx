// src/features/learning/challenges/components/ChallengesPage.tsx
/**
 * Challenge Giver screen. Shows the challenges, or the form when editing or
 * before the first batch. A new result closes the form.
 */
"use client";

import { useState } from "react";
import { ArrowLeft, ListChecks, Loader2, Pencil, RotateCcw, Sparkles, Trophy } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useChallengeGiver } from "../hooks/useChallengeGiver";
import { ChallengeFormBody } from "./ChallengeForm";
import { ChallengeResults } from "./ChallengeResults";

export function ChallengesPage() {
  const giver = useChallengeGiver();
  const { result, form } = giver;
  const [editing, setEditing] = useState(false);
  const shown = result && !editing ? result : null;

  async function generate() {
    if (await giver.give()) setEditing(false);
  }

  return (
    <div className="mx-auto w-full max-w-2xl space-y-4 p-4 md:p-6">
      <div className="flex items-center justify-between gap-2">
        <h1 className="flex items-center gap-2 text-lg font-semibold">
          <Trophy className="size-5" />
          Challenge Giver
        </h1>
        <div className="flex items-center gap-1">
          {shown ? (
            <Button type="button" variant="outline" size="icon" className="size-11 sm:size-8" onClick={() => setEditing(true)} aria-label="Edit form">
              <Pencil />
            </Button>
          ) : null}
          <Button type="button" variant="ghost" size="sm" className="h-11 sm:h-7" onClick={giver.reset} aria-label="Reset form and challenges">
            <RotateCcw />
            Reset
          </Button>
        </div>
      </div>

      {giver.error ? (
        <Alert variant="destructive">
          <AlertDescription>{giver.error}</AlertDescription>
        </Alert>
      ) : null}
      {giver.saveError ? (
        <Alert variant="destructive">
          <AlertDescription>{giver.saveError}</AlertDescription>
        </Alert>
      ) : null}

      {shown ? (
        <ChallengeResults
          result={shown}
          challengeType={form.challengeType}
          skillLevel={form.skillLevel}
          onToggleKept={giver.toggleKept}
        />
      ) : (
        <ChallengeFormBody giver={giver} />
      )}

      {shown ? (
        <Button type="button" className="h-11 w-full sm:h-9" variant="outline" disabled={giver.pending} onClick={() => void generate()}>
          {giver.pending ? <Loader2 className="animate-spin" /> : <ListChecks />}
          {giver.pending ? "Creating challenges…" : "Find more"}
        </Button>
      ) : (
        <div className="space-y-2">
          <Button type="button" className="h-11 w-full sm:h-9" disabled={giver.pending || !giver.ready} onClick={() => void generate()}>
            {giver.pending ? <Loader2 className="animate-spin" /> : <Sparkles />}
            {giver.pending ? "Creating challenges…" : "Give challenges"}
          </Button>
          {result ? (
            <Button type="button" className="h-11 w-full sm:h-9" variant="outline" disabled={giver.pending} onClick={() => setEditing(false)}>
              <ArrowLeft />
              Back to challenges
            </Button>
          ) : null}
        </div>
      )}
    </div>
  );
}
