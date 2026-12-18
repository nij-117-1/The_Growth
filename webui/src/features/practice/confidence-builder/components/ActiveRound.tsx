"use client";
// The round in progress. Three stages: rate your confidence, do the task, then rate again and save.
// Dropping the task is always available. Ported from the RN ActiveRound component.

import { useState } from "react";
import { CircleCheck, Flag, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { VoiceTextarea } from "@/features/voice";
import type { ConfidenceLogState } from "../hooks/useConfidenceLog";
import { ratingOptions } from "../options";
import { REFLECTION_MAX } from "../lib/validate";
import type { ActiveRound as Round, Rating } from "../types";

export type RoundStage = "before" | "doing" | "reflect";

export function roundStage(round: Round): RoundStage {
  if (round.before === null) return "before";
  return round.doneAt === null ? "doing" : "reflect";
}

export function ActiveRoundCard({ state, round }: { state: ConfidenceLogState; round: Round }) {
  const stage = roundStage(round);
  const [reflection, setReflection] = useState(round.reflection);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(action: () => Promise<boolean>) {
    setBusy(true);
    setError(null);
    const ok = await action();
    setBusy(false);
    if (!ok) setError(state.error ?? "Could not save. Try again.");
  }

  return (
    <Card>
      <CardHeader>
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
            <div className="flex items-center gap-2 font-medium">
              <Flag className="size-4" />
              Steps
            </div>
            <NumberedSteps items={round.task.steps} />
            {round.task.successSign !== "" ? (
              <p className="text-sm text-muted-foreground">You will know it worked when: {round.task.successSign}</p>
            ) : null}
            <p className="text-sm text-muted-foreground">
              You started at confidence {round.before}. Tap I did it when you finish.
            </p>
          </>
        ) : null}

        {stage === "reflect" ? (
          <>
            <p className="text-sm text-muted-foreground">Before: confidence {round.before} of 5</p>
            <RatingField
              label="How confident do you feel now?"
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

        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}

        <div className="flex flex-wrap gap-2">
          {stage === "doing" ? (
            <Button type="button" disabled={busy} onClick={() => void run(() => state.markTaskDone())}>
              <CircleCheck />
              I did it
            </Button>
          ) : null}
          {stage === "reflect" ? (
            <Button
              type="button"
              disabled={busy || round.after === null}
              onClick={() => void run(() => state.saveRound(reflection))}
            >
              <CircleCheck />
              Save to history
            </Button>
          ) : null}
          <Button type="button" variant="outline" disabled={busy} onClick={() => void run(() => state.dropTask())} aria-label="Drop this task" title="Drop this task" className="max-sm:size-11 max-sm:px-0">
            <Trash2 />
            <span className="max-sm:sr-only">Drop this task</span>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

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
    <div className="flex flex-col gap-2">
      <Label>{label}</Label>
      <div className="flex gap-2" role="radiogroup" aria-label={label}>
        {ratingOptions.map((option) => {
          const selected = option.value === value;
          return (
            <Button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={`Confidence ${option.value} of 5`}
              variant={selected ? "default" : "outline"}
              className="h-10 flex-1 rounded-full"
              disabled={disabled}
              onClick={() => onChange(option.value)}
            >
              {option.label}
            </Button>
          );
        })}
      </div>
      <p className="text-xs text-muted-foreground">1 is not confident, 5 is very confident.</p>
    </div>
  );
}

export function NumberedSteps({ items }: { items: string[] }) {
  return (
    <ol className="flex list-none flex-col gap-2 text-sm">
      {items.map((item, index) => (
        <li key={`${item}-${index}`} className="flex gap-2">
          <span className="text-muted-foreground">{index + 1}.</span>
          <span className="flex-1">{item}</span>
        </li>
      ))}
    </ol>
  );
}
