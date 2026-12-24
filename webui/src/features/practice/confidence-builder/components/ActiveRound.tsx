"use client";
// The round in progress. Three stages: rate your confidence, do the task, then rate again and save.
// In the second stage the user can set a day to try it. Drop needs a second tap. Ported from the RN ActiveRound component.

import { useState } from "react";
import { CircleCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { VoiceTextarea } from "@/features/voice";
import { MarkdownContent } from "@/components/ui/markdown-content";
import type { ConfidenceLogState } from "../hooks/useConfidenceLog";
import { ratingOptions } from "../options";
import { REFLECTION_MAX } from "../lib/validate";
import type { ActiveRound as Round, ConfidenceEntry, Rating } from "../types";
import { TwoTapButton } from "./TwoTapButton";

export type RoundStage = "before" | "doing" | "reflect";

export function roundStage(round: Round): RoundStage {
  if (round.before === null) return "before";
  return round.doneAt === null ? "doing" : "reflect";
}

/** Today's date in the user's local time, as YYYY-MM-DD. */
export function todayLocal(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

function formatDay(day: string): string {
  return new Date(`${day}T00:00:00`).toLocaleDateString();
}

/** What the home page needs to celebrate a saved round. */
export type SavedRound = Pick<ConfidenceEntry, "title" | "focus" | "before" | "after">;

const STAGE_TITLE: Record<RoundStage, string> = {
  before: "Step 1 of 3: rate how you feel",
  doing: "Step 2 of 3: try it",
  reflect: "Step 3 of 3: rate again and save",
};

export function ActiveRoundCard({
  state,
  round,
  onSaved,
}: {
  state: ConfidenceLogState;
  round: Round;
  onSaved: (saved: SavedRound) => void;
}) {
  const stage = roundStage(round);
  const [reflection, setReflection] = useState(round.reflection);
  const [planned, setPlanned] = useState(round.plannedFor ?? "");
  const [busy, setBusy] = useState(false);

  // The hook keeps the server's error message, so it is shown here, next to the buttons that failed.
  async function run(action: () => Promise<boolean>) {
    setBusy(true);
    await action();
    setBusy(false);
  }

  async function saveToHistory() {
    const { before, after } = round;
    const ok = await state.saveRound(reflection);
    if (ok && before !== null && after !== null) onSaved({ title: round.task.title, focus: round.focus, before, after });
    return ok;
  }

  const today = todayLocal();
  const overdue = stage === "doing" && round.plannedFor !== null && round.plannedFor < today;

  function changePlanned(value: string) {
    setPlanned(value);
    // A date field reports partly typed years (0002-…), so only a real upcoming day or a cleared field is saved.
    if (value === "" || value >= today) void state.plan(value === "" ? null : value);
  }

  return (
    <Card className="ring-primary/40">
      <CardHeader>
        <p className="text-xs font-medium text-primary">{STAGE_TITLE[stage]}</p>
        <CardTitle className="text-lg">{round.task.title}</CardTitle>
        {round.task.why !== "" ? <CardDescription>{round.task.why}</CardDescription> : null}
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        {stage === "before" ? (
          <RatingField
            label="How confident do you feel about this task now?"
            value={round.before}
            disabled={busy}
            onChange={(rating) => void run(() => state.rate(rating))}
          />
        ) : null}

        {stage === "doing" ? (
          <>
            <NumberedSteps items={round.task.steps} />
            {round.task.successSign !== "" ? <SuccessSign text={round.task.successSign} /> : null}
            {overdue ? (
              <p role="status" className="rounded-lg border bg-muted/40 p-3 text-sm">
                You planned this for {formatDay(round.plannedFor ?? today)}. Still want to try it? Pick a new day, or drop
                it if it no longer fits.
              </p>
            ) : null}
          </>
        ) : null}

        {stage === "reflect" ? (
          <>
            <RatingField
              label={`How confident do you feel now? (before: ${round.before} of 5)`}
              value={round.after}
              disabled={busy}
              onChange={(rating) => void run(() => state.rate(rating))}
            />
            <div className="flex flex-col gap-2">
              <Label htmlFor="cb-reflection">What happened? (optional)</Label>
              <VoiceTextarea
                id="cb-reflection"
                placeholder="e.g. I asked, and the answer helped"
                value={reflection}
                onChange={(event) => setReflection(event.target.value.slice(0, REFLECTION_MAX))}
                maxLength={REFLECTION_MAX}
                disabled={busy}
              />
            </div>
          </>
        ) : null}

        {stage === "doing" ? (
          <details className="text-sm">
            <summary className="flex min-h-11 cursor-pointer items-center font-medium sm:min-h-9">
              {round.plannedFor ? `Planned for ${formatDay(round.plannedFor)}` : "Plan a day (optional)"}
            </summary>
            <Input
              id="cb-planned"
              type="date"
              aria-label="Day you will try it"
              min={today}
              className="mt-2 h-11 w-full sm:h-9 sm:w-auto"
              value={planned}
              onChange={(event) => changePlanned(event.target.value)}
            />
          </details>
        ) : null}

        {state.error ? (
          <p role="alert" className="text-sm text-destructive">
            {state.error}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center gap-2">
          {stage === "doing" ? (
            <Button type="button" className="h-11 w-full sm:h-9 sm:w-auto" disabled={busy} onClick={() => void run(() => state.markTaskDone())}>
              <CircleCheck />
              I did it
            </Button>
          ) : null}
          {stage === "reflect" ? (
            <Button
              type="button"
              className="h-11 w-full sm:h-9 sm:w-auto"
              disabled={busy || round.after === null}
              onClick={() => void run(saveToHistory)}
            >
              <CircleCheck />
              Save to history
            </Button>
          ) : null}
          <TwoTapButton
            idleLabel="Drop this task"
            confirmLabel="Tap again to drop it and its rating"
            disabled={busy}
            className="h-11 w-full max-sm:mt-2 max-sm:border-transparent max-sm:text-muted-foreground sm:ml-auto sm:h-9 sm:w-auto"
            onConfirm={() => void run(() => state.dropTask())}
          />
        </div>
      </CardContent>
    </Card>
  );
}

export function SuccessSign({ text }: { text: string }) {
  return (
    <div className="rounded-lg bg-muted/40 p-3 text-sm">
      <p className="font-medium">You will know it worked when:</p>
      <MarkdownContent content={text} layout="prose" size="compact" listen={false} />
    </div>
  );
}

// Plain toggle buttons, not a radio group: a rating saves at once, so arrow keys must not pick a value.
function RatingField({
  label,
  value,
  disabled,
  onChange,
}: {
  label: string;
  value: Rating | null;
  disabled?: boolean;
  onChange: (rating: Rating) => void;
}) {
  return (
    <div className="flex flex-col gap-2" role="group" aria-label={label}>
      <p className="text-sm font-medium">{label}</p>
      <div className="flex gap-1 sm:gap-2">
        {ratingOptions.map((option) => (
          <Button
            key={option.value}
            type="button"
            aria-pressed={option.value === value}
            aria-label={`Confidence ${option.value} of 5`}
            variant={option.value === value ? "default" : "outline"}
            className="h-11 flex-1 rounded-full sm:h-10"
            disabled={disabled}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </Button>
        ))}
      </div>
      <div className="flex justify-between text-xs text-muted-foreground">
        <span>1: not confident</span>
        <span>5: very confident</span>
      </div>
    </div>
  );
}

export function NumberedSteps({ items }: { items: string[] }) {
  return (
    <ol className="flex list-none flex-col gap-2 text-sm">
      {items.map((item, index) => (
        <li key={`${item}-${index}`} className="flex gap-2">
          <span aria-hidden className="pt-0.5 text-muted-foreground">{index + 1}.</span>
          <MarkdownContent content={item} layout="prose" size="compact" listen={false} className="flex-1" />
        </li>
      ))}
    </ol>
  );
}
