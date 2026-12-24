// src/features/practice/foresight-trainer/components/results/ForesightBoard.tsx
/**
 * The running scenario. The main column follows the order of play: what your last decision caused,
 * the current scene, then the decision (pick an option or write one, say why, then ask the coach or
 * commit). Coach feedback sits beside it on wide screens and below it on phones.
 */
"use client";

import { useState } from "react";
import { Flag, Loader2, Sparkles, Timer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { VoiceTextarea } from "@/features/voice";
import { Disclosure } from "@/features/practice/components/Disclosure";
import { cn } from "@/lib/utils";
import { CUSTOM_OPTION_ID, isReadyToCommit, missingForCommit, storyMarkdown } from "../../lib/session";
import { CUSTOM_CHOICE_MAX, REASONING_MAX } from "../../types";
import type { ChoiceOption, Consequences, ForesightSession, ReviewRating } from "../../types";
import { CoachPanel } from "./ForesightFeedbackPanel";
import { ForesightReport } from "./ForesightReport";

/** Which request is in flight, if any. The composer is locked while one is. */
export type PendingAction = "review" | "commit" | "report" | null;

interface ForesightBoardProps {
  session: ForesightSession;
  pending: PendingAction;
  error: string | null;
  reportError: string | null;
  onDraftChange: (patch: Partial<ForesightSession["draft"]>) => void;
  onReview: () => void;
  onStopReview: () => void;
  onCommit: () => void;
  onRate: (rating: ReviewRating) => void;
  onRetryReport: () => void;
  onPractiseFocus: (focus: string) => void;
}

const riskTone: Record<string, string> = {
  low: "text-success",
  medium: "text-amber-700 dark:text-amber-400",
  high: "text-destructive",
};

const anchor = "scroll-mt-[calc(var(--navbar-height,4rem)+1rem)]";

function OptionCard({
  option,
  selected,
  onSelect,
}: {
  option: ChoiceOption;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={cn(
        "min-h-11 w-full rounded-lg border p-3 text-left outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-60",
        selected ? "border-primary bg-primary/10 ring-1 ring-primary" : "border-border hover:bg-muted/50",
      )}
    >
      <span className="block text-sm font-semibold">
        {option.id}. {option.title}
      </span>
      <span className="mt-1 block text-sm text-muted-foreground">{option.description}</span>
      <span className="mt-1.5 flex flex-wrap gap-x-2 text-xs text-muted-foreground">
        <span className="capitalize">{option.approach_type}</span>
        <span aria-hidden="true">·</span>
        <span className={cn("font-medium", riskTone[option.risk_level])}>{option.risk_level} risk</span>
        <span aria-hidden="true">·</span>
        <span>{option.time_cost}</span>
      </span>
    </button>
  );
}

/** What the last committed decision caused. This is the payoff, so it leads the next scene. */
function Aftermath({ consequences }: { consequences: Consequences }) {
  const list = (items: string[]) => items.map((item) => `- ${item}`).join("\n");
  const content = [
    `**Right away**\n\n${list(consequences.immediate_effects)}`,
    `**Later**\n\n${list(consequences.delayed_effects)}`,
    `**What you could not see:** ${consequences.hidden_reveal}`,
    `**New complication:** ${consequences.new_complication}`,
  ].join("\n\n");

  return (
    <Card className="border-primary/40">
      <CardContent className="space-y-2 p-4 sm:p-5">
        <h2 className="text-sm font-semibold">What your decision caused</h2>
        <MarkdownContent content={content} layout="prose" size="compact" listen={false} />
      </CardContent>
    </Card>
  );
}

export function ForesightBoard({
  session,
  pending,
  error,
  reportError,
  onDraftChange,
  onReview,
  onStopReview,
  onCommit,
  onRate,
  onRetryReport,
  onPractiseFocus,
}: ForesightBoardProps) {
  const { scenario, scene, options, draft, complete, consequences, sceneNumber } = session;
  const busy = pending !== null;
  const customSelected = draft.optionId === CUSTOM_OPTION_ID;
  const ready = isReadyToCommit(draft) && !busy;
  const missing = missingForCommit(draft);
  const last = sceneNumber === scenario.max_scenes;
  // Commit cannot be undone, so it takes a second tap. Any change to the draft asks again.
  const draftKey = JSON.stringify([sceneNumber, draft]);
  const [armedKey, setArmedKey] = useState<string | null>(null);
  const confirming = armedKey === draftKey;
  // The current scene is on screen already, so "story so far" leaves it out until the story ends.
  const past = complete ? session.log : session.log.slice(0, -1);

  return (
    <div id="foresight-turn" className={cn("grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]", anchor)}>
      <div className="min-w-0 space-y-4">
        {complete && (
          <ForesightReport
            session={session}
            pending={pending === "report"}
            busy={busy}
            error={reportError}
            onRetry={onRetryReport}
            onPractiseFocus={onPractiseFocus}
          />
        )}

        {consequences && <Aftermath consequences={consequences} />}

        {!complete && (
          <Card>
            <CardContent className="space-y-3 p-4 sm:p-5">
              <h2 className="text-sm font-semibold">
                Scene {sceneNumber} of {scenario.max_scenes}
              </h2>
              <MarkdownContent content={scene.scene_narrative} layout="prose" className="text-base sm:text-sm" />
              {scene.time_pressure && (
                <p className="flex items-start gap-2 rounded-lg bg-amber-500/10 p-3 text-sm text-amber-700 dark:text-amber-400">
                  <Timer className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                  <span>{scene.time_pressure}</span>
                </p>
              )}
            </CardContent>
          </Card>
        )}

        {!complete && (
          <Card>
            <CardContent className="space-y-4 p-4 sm:p-5">
              <fieldset disabled={busy} className="min-w-0 space-y-2">
                <legend className="mb-2 text-base font-semibold">{scene.decision_point}</legend>
                {options.map((option) => (
                  <OptionCard
                    key={option.id}
                    option={option}
                    selected={draft.optionId === option.id}
                    onSelect={() => onDraftChange({ optionId: option.id })}
                  />
                ))}
                <button
                  type="button"
                  aria-pressed={customSelected}
                  onClick={() => onDraftChange({ optionId: CUSTOM_OPTION_ID })}
                  className={cn(
                    "min-h-11 w-full rounded-lg border border-dashed p-3 text-left text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                    customSelected ? "border-primary bg-primary/10 ring-1 ring-primary" : "border-border hover:bg-muted/50",
                  )}
                >
                  Something else: write my own option
                </button>
                {customSelected && (
                  <div className="space-y-1.5">
                    <Label htmlFor="foresight_custom_choice">Your own option</Label>
                    <VoiceTextarea
                      id="foresight_custom_choice"
                      value={draft.customChoice}
                      maxLength={CUSTOM_CHOICE_MAX}
                      onChange={(event) => onDraftChange({ customChoice: event.target.value })}
                      placeholder={session.customOptionPrompt}
                      className="min-h-16 bg-transparent max-lg:text-base"
                    />
                  </div>
                )}
              </fieldset>

              <div className="space-y-1.5">
                <Label htmlFor="foresight_reasoning">Why? What happens next?</Label>
                <p id="foresight-reasoning-hint" className="text-xs text-muted-foreground">
                  Two or three sentences: who is affected, what could backfire, and what follows.
                </p>
                <VoiceTextarea
                  id="foresight_reasoning"
                  aria-describedby="foresight-reasoning-hint"
                  value={draft.reasoning}
                  maxLength={REASONING_MAX}
                  onChange={(event) => onDraftChange({ reasoning: event.target.value })}
                  placeholder="I expect… The risk is… After that…"
                  disabled={busy}
                  className="min-h-24 bg-transparent max-lg:text-base"
                />
              </div>

              <div className="space-y-2">
                <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={onReview}
                    disabled={!ready}
                    aria-describedby="foresight-next-step"
                    className="h-11 sm:h-11 gap-2 lg:h-9"
                  >
                    {pending === "review" ? (
                      <Loader2 className="h-4 w-4 motion-safe:animate-spin" />
                    ) : (
                      <Sparkles className="h-4 w-4" />
                    )}
                    Check my thinking first
                  </Button>
                  <Button
                    type="button"
                    onClick={() => {
                      if (!confirming) return setArmedKey(draftKey);
                      setArmedKey(null);
                      onCommit();
                    }}
                    disabled={!ready}
                    aria-describedby="foresight-next-step"
                    className="h-11 sm:h-11 gap-2 lg:h-9"
                  >
                    {pending === "commit" ? (
                      <Loader2 className="h-4 w-4 motion-safe:animate-spin" />
                    ) : (
                      <Flag className="h-4 w-4" />
                    )}
                    {confirming ? "Tap again to lock it in" : "Commit decision"}
                  </Button>
                </div>
                <div className="flex flex-wrap items-center justify-end gap-2">
                  <p id="foresight-next-step" role="status" className="text-xs text-muted-foreground">
                    {pending === "review"
                      ? "The coach is reading your draft. The story has not moved."
                      : pending === "commit"
                        ? "Writing what happens next…"
                        : (missing ??
                          (confirming
                            ? "This cannot be undone."
                            : last
                              ? "Final scene. Committing ends the scenario and writes your report."
                              : "Checking is free to repeat. Committing locks your choice and moves the story."))}
                  </p>
                  {pending === "review" && (
                    <Button type="button" variant="ghost" size="sm" className="h-11 sm:h-11 lg:h-8" onClick={onStopReview}>
                      Stop waiting
                    </Button>
                  )}
                </div>
                {error && (
                  <p role="alert" className="text-sm text-destructive">
                    {error} Your choice and reasoning are still here.
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {past.length > 0 && (
          <Disclosure title="Story so far" className="bg-card">
            <MarkdownContent content={storyMarkdown(past)} layout="prose" size="compact" listen={false} />
          </Disclosure>
        )}
      </div>

      <CoachPanel session={session} onRate={onRate} />
    </div>
  );
}
