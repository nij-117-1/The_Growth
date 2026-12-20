// src/features/practice/foresight-trainer/components/results/ForesightBoard.tsx
/**
 * The running scenario. The chat holds the story and the committed decisions only. The composer sits
 * above the coach feedback: pick an option (or write one), give reasoning, then either ask the coach
 * for feedback (the story does not move, so you can revise and submit again) or commit (the story
 * moves on).
 */
"use client";

import { Flag, Loader2, Sparkles, Timer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { VoiceTextarea } from "@/features/voice";
import { ChatTranscript } from "@/features/practice/components/chat/ChatTranscript";
import { cn } from "@/lib/utils";
import { CUSTOM_OPTION_ID, isReadyToCommit, missingForCommit } from "../../lib/session";
import type { ChoiceOption, ForesightSession, ReviewRating } from "../../types";
import { ForesightFeedbackPanel } from "./ForesightFeedbackPanel";

/** Which request is in flight, if any. The composer is locked while one is. */
export type PendingAction = "review" | "commit" | "report" | null;

interface ForesightBoardProps {
  session: ForesightSession;
  pending: PendingAction;
  error: string | null;
  reportError: string | null;
  onDraftChange: (patch: Partial<ForesightSession["draft"]>) => void;
  onReview: () => void;
  onCommit: () => void;
  onRate: (rating: ReviewRating) => void;
  onRetryReport: () => void;
}

const OPTION_LETTERS = ["A", "B", "C", "D", "E", "F"];

const riskTone: Record<string, string> = {
  low: "text-success",
  medium: "text-amber-700 dark:text-amber-400",
  high: "text-destructive",
};

/** A short quote of a reasoning, for the "coach last reviewed" note. */
function preview(text: string, max = 90): string {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length > max ? `${clean.slice(0, max).trimEnd()}…` : clean;
}

function OptionCard({
  option,
  letter,
  selected,
  disabled,
  onSelect,
}: {
  option: ChoiceOption;
  letter: string;
  selected: boolean;
  disabled: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      disabled={disabled}
      className={cn(
        "min-h-11 w-full rounded-lg border p-3 text-left outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-60",
        selected ? "border-primary bg-primary/5" : "border-border hover:bg-muted/50",
      )}
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
        <div className="min-w-0">
          <p className="font-medium">
            <span className="mr-2 inline-flex h-5 w-5 items-center justify-center rounded-full bg-muted text-xs font-semibold">
              {letter}
            </span>
            {option.title}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">{option.description}</p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-x-3 gap-y-1 text-xs sm:flex-col sm:items-end sm:gap-1">
          <span className="capitalize text-muted-foreground">{option.approach_type}</span>
          <span className={cn("font-medium", riskTone[option.risk_level] ?? "")}>{option.risk_level} risk</span>
          <span className="text-muted-foreground">{option.time_cost}</span>
        </div>
      </div>
    </button>
  );
}

export function ForesightBoard({
  session,
  pending,
  error,
  reportError,
  onDraftChange,
  onReview,
  onCommit,
  onRate,
  onRetryReport,
}: ForesightBoardProps) {
  const { scenario, scene, options, draft, complete, review } = session;
  const busy = pending !== null;
  const customSelected = draft.optionId === CUSTOM_OPTION_ID;
  const ready = isReadyToCommit(draft) && !busy;
  const missing = missingForCommit(draft);
  const remaining = scenario.max_scenes - session.sceneNumber;
  const reviewedThisScene = review && review.scene_number === session.sceneNumber ? review : null;

  return (
    <div className="space-y-4 xl:grid xl:grid-cols-2 xl:items-start xl:gap-4 xl:space-y-0">
      <div className="min-w-0 space-y-4">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="rounded-full border border-border px-2.5 py-0.5 font-medium">
            Scene {session.sceneNumber} of {scenario.max_scenes}
          </span>
          <span className="rounded-full border border-border px-2.5 py-0.5 font-medium capitalize">{scenario.theme}</span>
          <span className="rounded-full border border-border px-2.5 py-0.5 text-xs font-medium capitalize">
            {scenario.role}
          </span>
          <span className="rounded-full border border-border px-2.5 py-0.5 text-xs font-medium capitalize">
            {scenario.setting}
          </span>
          <span className="rounded-full border border-border px-2.5 py-0.5 text-xs font-medium capitalize">
            {scenario.difficulty} · {scenario.stakes} stakes
          </span>
        </div>

        <Card>
          <CardContent className="p-0">
            <ChatTranscript
              messages={session.log}
              isPending={pending === "commit" && !complete}
              emptyDescription="The opening scene appears here."
            />
            {complete && (
              <div className="border-t border-border p-4 text-sm text-muted-foreground">
                The scenario is complete. The report is in the panel. To play again, go back to setup and start a new scenario.
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="min-w-0 space-y-4">
        {!complete && (
          <div id="foresight-composer" className="scroll-mt-[calc(var(--navbar-height,4rem)+1rem)]">
          <Card>
            <CardContent className="space-y-4 p-4 sm:p-5">
              {scene.time_pressure && (
                <div className="flex items-start gap-2 rounded-lg bg-amber-500/10 p-3 text-sm text-amber-700 dark:text-amber-400">
                  <Timer className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{scene.time_pressure}</span>
                </div>
              )}

              <fieldset disabled={busy} className="space-y-2">
                <legend className="mb-2 text-sm font-medium">{scene.decision_point}</legend>
                {options.map((option, index) => (
                  <OptionCard
                    key={option.id}
                    option={option}
                    letter={OPTION_LETTERS[index] ?? String(index + 1)}
                    selected={draft.optionId === option.id}
                    disabled={busy}
                    onSelect={() => onDraftChange({ optionId: option.id })}
                  />
                ))}

                <button
                  type="button"
                  aria-pressed={customSelected}
                  onClick={() => onDraftChange({ optionId: CUSTOM_OPTION_ID })}
                  className={cn(
                    "min-h-11 w-full rounded-lg border border-dashed p-2.5 text-left text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                    customSelected ? "border-primary bg-primary/5" : "border-border hover:bg-muted/50",
                  )}
                >
                  Write your own option instead
                </button>
                {customSelected && (
                  <div className="mt-2 space-y-1.5">
                    <Label htmlFor="foresight_custom_choice" className="text-sm font-medium">
                      Your own option
                    </Label>
                    <VoiceTextarea
                    id="foresight_custom_choice"
                    value={draft.customChoice}
                    onChange={(event) => onDraftChange({ customChoice: event.target.value })}
                    placeholder={session.customOptionPrompt}
                    className="min-h-16 resize-none bg-transparent"
                  />
                  </div>
                )}
              </fieldset>

              <div className="space-y-1.5">
                <Label htmlFor="foresight_reasoning" className="text-sm font-medium">
                  Your reasoning
                </Label>
                <p id="foresight-reasoning-hint" className="text-xs text-muted-foreground">
                  Two or three sentences: who is affected, what could backfire, and what follows from it.
                </p>
                <VoiceTextarea
                  id="foresight_reasoning"
                  aria-describedby="foresight-reasoning-hint"
                  value={draft.reasoning}
                  onChange={(event) => onDraftChange({ reasoning: event.target.value })}
                  placeholder="Who is affected? What could go wrong? What happens after this?"
                  disabled={busy}
                  className="min-h-24 resize-none bg-transparent"
                />
                {reviewedThisScene && (
                  <p className="text-xs text-muted-foreground">
                    Coach last reviewed: <span className="italic">“{preview(reviewedThisScene.reasoning)}”</span>. Its
                    feedback is below.
                  </p>
                )}
              </div>

              {/* Next to the fields it is about, so the user sees what to fix before pressing a button. */}
              {!busy && missing && (
                <p id="foresight-missing" className="text-sm font-medium text-amber-700 dark:text-amber-400">
                  {missing}
                </p>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={onReview}
                    disabled={!ready}
                    aria-describedby={missing ? "foresight-missing" : undefined}
                    className="h-11 w-full gap-2 sm:h-9"
                  >
                    {pending === "review" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                    {pending === "review" ? "Coach is reviewing…" : "Get coach feedback"}
                  </Button>
                  <p className="text-xs text-muted-foreground">
                    Feedback only. Revise and resubmit as often as you like. The story does not move.
                  </p>
                </div>
                <div className="space-y-1.5">
                  <Button
                    type="button"
                    onClick={onCommit}
                    disabled={!ready}
                    aria-describedby={missing ? "foresight-missing" : undefined}
                    className="h-11 w-full gap-2 sm:h-9"
                  >
                    {pending === "commit" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Flag className="h-4 w-4" />}
                    {pending === "commit" ? "Story is moving on…" : "Commit to this decision"}
                  </Button>
                  <p className="text-xs text-muted-foreground">
                    Locks in this choice. The story moves on, and what follows appears in the panel.
                  </p>
                </div>
              </div>

              {!busy && (
                <p className="text-xs text-muted-foreground">
                  {remaining > 0
                    ? `${remaining} scene${remaining === 1 ? "" : "s"} to go after this one`
                    : "This is the final scene. Committing ends the scenario."}
                </p>
              )}
              {error && (
                <p role="alert" className="text-sm text-destructive">
                  {error} Your choice and reasoning are still here.
                </p>
              )}
            </CardContent>
          </Card>
          </div>
        )}

        <ForesightFeedbackPanel
          session={session}
          pending={pending}
          reportError={reportError}
          onRate={onRate}
          onRetryReport={onRetryReport}
        />
      </div>
    </div>
  );
}
