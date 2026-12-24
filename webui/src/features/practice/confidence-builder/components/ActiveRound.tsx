"use client";
// The round in progress. Three stages: rate your confidence, do the task, then rate again and save.
// The user can set a day to try it, and drop the task with a second tap. Ported from the RN ActiveRound component.

import { useRef, useState, type KeyboardEvent } from "react";
import { CircleCheck, Flag } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { VoiceTextarea } from "@/features/voice";
import { MarkdownContent } from "@/components/ui/markdown-content";
import type { ConfidenceLogState } from "../hooks/useConfidenceLog";
import { ratingOptions } from "../options";
import { REFLECTION_MAX } from "../lib/validate";
import type { ActiveRound as Round, Rating } from "../types";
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

export function ActiveRoundCard({ state, round }: { state: ConfidenceLogState; round: Round }) {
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
    const ok = await state.saveRound(reflection);
    if (ok) toast.success("Saved to your history");
    return ok;
  }

  const today = todayLocal();
  const overdue = stage === "doing" && round.plannedFor !== null && round.plannedFor < today;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">{round.task.title}</CardTitle>
        {round.task.why !== "" ? <CardDescription><MarkdownContent content={round.task.why} listen={false} className="text-sm" /></CardDescription> : null}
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
              <div className="text-sm text-muted-foreground">
              <p className="font-medium">You will know it worked when:</p>
              <MarkdownContent content={round.task.successSign} listen={false} className="text-sm text-muted-foreground" />
            </div>
            ) : null}
            <p className="text-sm text-muted-foreground">
              You started at confidence {round.before}. Tap I did it when you finish.
            </p>
            {overdue ? (
              <p role="status" className="rounded-lg border bg-muted/40 p-3 text-sm">
                You planned this for {formatDay(round.plannedFor ?? today)}. Still want to try it? Tap I did it when you
                finish, or drop it if it no longer fits.
              </p>
            ) : null}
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

        {stage !== "reflect" ? (
          <div className="flex flex-col gap-2">
            <Label htmlFor="cb-planned">When will you try it? (optional)</Label>
            <Input
              id="cb-planned"
              type="date"
              min={today}
              className="h-11 w-full sm:h-9 sm:w-auto"
              value={planned}
              disabled={busy}
              onChange={(event) => {
                setPlanned(event.target.value);
                void run(() => state.plan(event.target.value === "" ? null : event.target.value));
              }}
            />
          </div>
        ) : null}

        {state.error ? (
          <p role="alert" className="text-sm text-destructive">
            {state.error}
          </p>
        ) : null}

        <div className="flex flex-wrap gap-2">
          {stage === "doing" ? (
            <Button type="button" className="h-11 sm:h-9" disabled={busy} onClick={() => void run(() => state.markTaskDone())}>
              <CircleCheck />
              I did it
            </Button>
          ) : null}
          {stage === "reflect" ? (
            <Button
              type="button"
              className="h-11 sm:h-9"
              disabled={busy || round.after === null}
              onClick={() => void run(saveToHistory)}
            >
              <CircleCheck />
              Save to history
            </Button>
          ) : null}
          <TwoTapButton
            idleLabel="Drop this task"
            confirmLabel={`Tap again to drop "${round.task.title}"`}
            disabled={busy}
            className="h-11 w-full sm:ml-auto sm:h-9 sm:w-auto"
            onConfirm={() => void run(() => state.dropTask())}
          />
        </div>
        {stage !== "before" ? (
          <p className="text-xs text-muted-foreground">Dropping removes this round, including your before rating.</p>
        ) : null}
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
  const groupRef = useRef<HTMLDivElement>(null);
  // Roving focus: only the selected value (or the first, when none is set) is in the tab order.
  const tabStop = value ?? ratingOptions[0].value;

  function moveWithArrows(event: KeyboardEvent<HTMLDivElement>) {
    const step = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 0;
    if (step === 0 || disabled) return;
    event.preventDefault();
    const current = ratingOptions.findIndex((option) => option.value === tabStop);
    const next = Math.min(ratingOptions.length - 1, Math.max(0, current + step));
    onChange(ratingOptions[next].value);
    groupRef.current?.querySelectorAll<HTMLButtonElement>('[role="radio"]')[next]?.focus();
  }

  return (
    <div className="flex flex-col gap-2">
      <Label>{label}</Label>
      <div ref={groupRef} className="flex gap-1 sm:gap-2" role="radiogroup" aria-label={label} onKeyDown={moveWithArrows}>
        {ratingOptions.map((option) => {
          const selected = option.value === value;
          return (
            <Button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={`Confidence ${option.value} of 5`}
              tabIndex={option.value === tabStop ? 0 : -1}
              variant={selected ? "default" : "outline"}
              className="h-11 flex-1 rounded-full sm:h-10"
              disabled={disabled}
              onClick={() => onChange(option.value)}
            >
              {option.label}
            </Button>
          );
        })}
      </div>
      <p className="text-xs text-muted-foreground">1 is not confident, 5 is very confident. Use the arrow keys to move.</p>
    </div>
  );
}

export function NumberedSteps({ items }: { items: string[] }) {
  return (
    <ol className="flex list-none flex-col gap-2 text-sm">
      {items.map((item, index) => (
        <li key={`${item}-${index}`} className="flex gap-2">
          <span className="text-muted-foreground">{index + 1}.</span>
          <MarkdownContent content={item} listen={false} className="min-w-0 flex-1 text-sm" />
        </li>
      ))}
    </ol>
  );
}
