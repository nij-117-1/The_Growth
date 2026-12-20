// src/features/learning/challenges/components/ChallengesPage.tsx
/**
 * Challenge Giver screen. The form comes first. Once challenges are back, they show as the result,
 * and Find more runs again from the result. A new result replaces the form's last run.
 */
"use client";

import { useRef, useState, type FormEvent } from "react";
import { ListChecks, Loader2, RotateCcw, Sparkles } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { useChallengeGiver } from "../hooks/useChallengeGiver";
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

  async function generate() {
    await giver.give();
  }

  // A failed run shows next to the button that started it. A failed save shows at the top.
  const runError = giver.error ? (
    <Alert variant="destructive">
      <AlertDescription>{giver.error}</AlertDescription>
    </Alert>
  ) : null;
  const saveAlert = giver.saveError ? (
    <Alert variant="destructive">
      <AlertDescription>{giver.saveError}</AlertDescription>
    </Alert>
  ) : null;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (topicBlank || giver.pending) return;
    void generate();
  }

  const formPage = (
    <form onSubmit={submit} className="space-y-4">
      {result ? null : saveAlert}
      <ChallengeFormBody giver={giver} />
      {result ? null : runError}
      <Button type="submit" className="h-11 w-full sm:h-9" disabled={giver.pending || !giver.ready || topicBlank}>
        {giver.pending ? <Loader2 className="animate-spin" /> : <Sparkles />}
        {giver.pending ? "Creating challenges…" : "Give challenges"}
      </Button>
      <p className="text-xs text-muted-foreground">
        AI-generated. Your topic, challenge type, level, time, and instructions are sent to an AI model.
      </p>
    </form>
  );

  const resultPage = result ? (
    <div className="space-y-4">
      {saveAlert}
      {resultView === "kept" ? runError : null}
      <Tabs value={resultView} onValueChange={(value) => setResultView(value === "kept" ? "kept" : "all")}>
        <TabsList className="h-9 w-full max-sm:h-11">
          <TabsTrigger value="all">All challenges</TabsTrigger>
          <TabsTrigger value="kept">Kept ({giver.keptCount})</TabsTrigger>
        </TabsList>
        <TabsContent value="all" className="space-y-4">
          <ChallengeResults result={result} challengeType={form.challengeType} skillLevel={form.skillLevel} onToggleKept={giver.toggleKept} />
          {runError}
          <Button type="button" className="h-11 w-full sm:h-9" variant="outline" disabled={giver.pending} onClick={() => void generate()}>
            {giver.pending ? <Loader2 className="animate-spin" /> : <ListChecks />}
            {giver.pending ? "Creating challenges…" : "Find more"}
          </Button>
          {result.challenges.length > 0 ? (
            <p className="text-center text-xs text-muted-foreground">
              {giver.keptCount > 0
                ? "Ticked challenges stay. The rest are replaced when you find more."
                : "Tick a challenge to keep it when you find more."}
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
      description="Get practice challenges for a topic or skill, then keep the ones you want."
      headerAction={
        <Button
          type="button"
          variant={confirmingReset ? "destructive" : "ghost"}
          size="sm"
          className="h-11 sm:h-7"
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
