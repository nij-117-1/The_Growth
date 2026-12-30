// src/features/learning/challenges/components/ChallengesPage.tsx
// Adopted design (design-lab, 2026-12-30). Differs on purpose: the setup is a topic and one action,
// with the other choices behind a "Tune" summary, so the main action is never far down the page.
// A passed check offers a harder challenge as the next step, and the result shows a progress line.
/**
 * Challenge Giver screen. The form comes first. Once challenges are back, they show as the result,
 * and Find more runs again from the result. A new result replaces the form's last run.
 */
"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { ListChecks, Loader2, RotateCcw, Sparkles } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { useChallengeGiver } from "../hooks/useChallengeGiver";
import type { ChallengeFormValues } from "../types";
import { ChallengeFormBody } from "./ChallengeForm";
import { ChallengeResults } from "./ChallengeResults";
import { KeptChallenges } from "./KeptChallenges";

/** Time the user has to tap Reset a second time before the confirm lapses. */
const RESET_CONFIRM_MS = 4000;

type ResultView = "all" | "kept";

export function ChallengesPage() {
  const giver = useChallengeGiver();
  const { result, form } = giver;
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [resultView, setResultView] = useState<ResultView>("all");
  const resetTimer = useRef<number | undefined>(undefined);
  const topicBlank = form.topic.trim() === "";
  // Reset deletes the saved result and any ticked challenges, so it needs a second tap when there is content.
  const hasContent = Boolean(result) || form.topic !== "" || form.instructions !== "";

  function onReset() {
    window.clearTimeout(resetTimer.current);
    if (!hasContent || confirmingReset) {
      setConfirmingReset(false);
      giver.reset();
      return;
    }
    setConfirmingReset(true);
    resetTimer.current = window.setTimeout(() => setConfirmingReset(false), RESET_CONFIRM_MS);
  }

  // Where the last run started, so its error shows beside that button only.
  const [runFrom, setRunFrom] = useState<"form" | "result" | "harder">("form");
  // The card whose "harder" button started the last run.
  const [harderIndex, setHarderIndex] = useState<number | null>(null);

  async function generate(from: "form" | "result" | "harder", overrides?: Partial<ChallengeFormValues>) {
    setRunFrom(from);
    await giver.give(overrides);
  }

  // A failed run shows next to the button that started it. A failed save shows at the top.
  const runError = giver.error ? (
    <Alert variant="destructive">
      <AlertDescription>{giver.error}</AlertDescription>
    </Alert>
  ) : null;
  // With no skill active, the notice in the form already says why nothing can be loaded or saved.
  const storageError = giver.noSkill ? null : giver.loadError ?? giver.saveError;
  const saveAlert = storageError ? (
    <Alert variant="destructive">
      <AlertDescription>{storageError}</AlertDescription>
    </Alert>
  ) : null;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (topicBlank || giver.pending) return;
    void generate("form");
  }

  const formPage = (
    <form onSubmit={submit} className="space-y-4">
      {result ? null : saveAlert}
      {giver.noSkill ? (
        <p role="status" className="rounded-md border border-border bg-muted/50 p-3 text-sm text-muted-foreground">
          No skill is active, so this draft and your kept challenges will not be saved. <Link href="/learn" className="font-medium text-foreground underline underline-offset-2">Choose a skill on Learn</Link> to save them per skill.
        </p>
      ) : null}
      <ChallengeFormBody giver={giver} />
      {runError && (!result || runFrom === "form") ? <div data-form-actions>{runError}</div> : null}
      <div className="max-md:sticky max-md:bottom-0 max-md:z-10 max-md:-mx-2 max-md:bg-background max-md:px-2 max-md:pt-2 max-md:pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        <Button type="submit" className="h-11 sm:h-11 w-full md:h-9" disabled={giver.pending || !giver.ready || topicBlank}>
          {giver.pending ? <Loader2 className="animate-spin" /> : <Sparkles />}
          {giver.pending ? "Creating challenges…" : "Give challenges"}
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        AI-generated. Your topic, challenge type, level, time, and instructions are sent to an AI model.
      </p>
    </form>
  );

  const resultPage = result ? (
    <div className="space-y-4">
      {saveAlert}
      <Tabs value={resultView} onValueChange={(value) => setResultView(value === "kept" ? "kept" : "all")}>
        <TabsList className="h-9 w-full max-md:h-12!">
          <TabsTrigger value="all">All challenges</TabsTrigger>
          <TabsTrigger value="kept">Kept ({giver.keptCount})</TabsTrigger>
        </TabsList>
        <TabsContent value="all" className="space-y-4">
          <ChallengeResults
            giver={giver}
            result={result}
            challengeType={form.challengeType}
            skillLevel={form.skillLevel}
            onToggleKept={giver.toggleKept}
            harder={{
              activeIndex: runFrom === "harder" ? harderIndex : null,
              error: runFrom === "harder" ? giver.error : null,
              pending: giver.pending,
              onRun: (index, skillLevel) => {
                setHarderIndex(index);
                void generate("harder", { skillLevel });
              },
            }}
          />
          {runFrom === "result" ? runError : null}
          <Button type="button" className="h-11 sm:h-11 w-full md:h-9" variant="outline" disabled={giver.pending} onClick={() => void generate("result")}>
            {giver.pending ? <Loader2 className="animate-spin" /> : <ListChecks />}
            {giver.pending ? "Creating challenges…" : "New challenges"}
          </Button>
          {result.challenges.length > 0 ? (
            <p className="text-center text-xs text-muted-foreground">
              {giver.keptCount > 0
                ? "Ticked and answered challenges stay. The rest are replaced."
                : "Tick a challenge to keep it before asking for new ones."}
            </p>
          ) : null}
          <p className="text-center text-xs text-muted-foreground">AI-generated. Check each challenge before you rely on it.</p>
        </TabsContent>
        <TabsContent value="kept">
          <KeptChallenges
            challenges={result.challenges}
            topic={form.topic}
            challengeType={form.challengeType}
            skillLevel={form.skillLevel}
            onUpdate={giver.updateChallenge}
            onToggleKept={giver.toggleKept}
          />
        </TabsContent>
      </Tabs>
    </div>
  ) : null;

  return (
    <ExplainerPageShell
      title="Challenge Giver"
      description="Practise a skill: get a challenge sized to your level and time, write your answer, and have it checked."
      headerAction={
        <Button
          type="button"
          variant={confirmingReset ? "destructive" : "ghost"}
          size="sm"
          className="h-11 sm:h-11 md:h-7"
          onClick={onReset}
        >
          <RotateCcw />
          {confirmingReset ? "Tap again to reset" : "Reset"}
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
