// src/features/learning/challenges/components/ChallengesPage.tsx
/**
 * Challenge Giver screen. The form comes first. Once challenges are back, they show as the result,
 * and Find more runs again from the result. A new result replaces the form's last run.
 */
"use client";

import type { FormEvent } from "react";
import { ListChecks, Loader2, RotateCcw, Sparkles } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { useChallengeGiver } from "../hooks/useChallengeGiver";
import { ChallengeFormBody } from "./ChallengeForm";
import { ChallengeResults } from "./ChallengeResults";

export function ChallengesPage() {
  const giver = useChallengeGiver();
  const { result, form } = giver;

  async function generate() {
    await giver.give();
  }

  const alerts = (
    <>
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
    </>
  );

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void generate();
  }

  const formPage = (
    <form onSubmit={submit} className="space-y-4">
      {result ? null : alerts}
      <ChallengeFormBody giver={giver} />
      <Button type="submit" className="h-11 w-full sm:h-9" disabled={giver.pending || !giver.ready}>
        {giver.pending ? <Loader2 className="animate-spin" /> : <Sparkles />}
        {giver.pending ? "Creating challenges…" : "Give challenges"}
      </Button>
    </form>
  );

  const resultPage = result ? (
    <div className="space-y-4">
      {alerts}
      <ChallengeResults result={result} challengeType={form.challengeType} skillLevel={form.skillLevel} onToggleKept={giver.toggleKept} />
      <Button type="button" className="h-11 w-full sm:h-9" variant="outline" disabled={giver.pending} onClick={() => void generate()}>
        {giver.pending ? <Loader2 className="animate-spin" /> : <ListChecks />}
        {giver.pending ? "Creating challenges…" : "Find more"}
      </Button>
    </div>
  ) : null;

  return (
    <ExplainerPageShell
      title="Challenge Giver"
      description="Get practice challenges for a topic or skill, then keep the ones you want."
      headerAction={
        <Button type="button" variant="ghost" size="sm" className="h-11 sm:h-7" onClick={giver.reset} aria-label="Reset form and challenges">
          <RotateCcw />
          Reset
        </Button>
      }
      busy={giver.pending}
      busyLabel="Creating challenges…"
      hasResult={Boolean(result)}
      form={formPage}
      result={resultPage}
    />
  );
}
