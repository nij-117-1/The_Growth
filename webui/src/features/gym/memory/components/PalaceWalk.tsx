"use client";
/** One palace round: place an item at each stop, then walk the route again and recall them. */
import { useState } from "react";
import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createRng } from "../../think/lib/rng";
import { recordPalaceResultAction } from "../actions";
import { pickWords } from "../lib/generate";
import { MAX_LEVEL, sizeFor } from "../lib/levels";
import type { Palace } from "../lib/palace";
import { scoreInOrder, type Score } from "../lib/score";
import { focusOnMount, newSeed, type Outcome, StudyClock, useRounds } from "./shared";

type LastSave = "idle" | "saving" | "saved" | "failed";

export function PalaceWalk({
  palace,
  level,
  rounds,
  onClose,
  onEdit,
  onSaved,
}: {
  palace: Palace;
  level: number;
  rounds: ReturnType<typeof useRounds>;
  onClose: () => void;
  onEdit: () => void;
  /** Gives the list the palace's updated last walk. */
  onSaved: (palaces: Palace[]) => void;
}) {
  const { outcome, save, finish, clear, retry } = rounds;
  const make = () => pickWords(createRng(newSeed()), Math.min(palace.places.length, sizeFor("palace", level)));
  const [items, setItems] = useState(make);
  const [step, setStep] = useState(0);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [fields, setFields] = useState<string[]>([]);
  const [empty, setEmpty] = useState(false);
  const [lastSave, setLastSave] = useState<LastSave>("idle");
  const places = palace.places.slice(0, items.length);

  const again = () => {
    clear();
    setItems(make());
    setStep(0);
    setStartedAt(null);
    setFields([]);
    setEmpty(false);
    setLastSave("idle");
  };

  /** Saves the palace's last walk. Kept apart from the round log so a failure can be retried on its own. */
  const keepLast = (score: Score) => {
    setLastSave("saving");
    recordPalaceResultAction({ id: palace.id, correct: score.correct, total: score.total })
      .then((result) => {
        if (result.ok) {
          setLastSave("saved");
          onSaved(result.palaces);
        } else setLastSave("failed");
      })
      .catch(() => setLastSave("failed"));
  };

  const check = (event: React.FormEvent) => {
    event.preventDefault();
    if (startedAt === null) return;
    if (!fields.some((f) => f?.trim()) && !empty) return setEmpty(true);
    const score = scoreInOrder(items, fields);
    finish(score, performance.now() - startedAt);
    keepLast(score);
  };

  return (
    <section className="space-y-4 rounded-xl border bg-card p-4" aria-label={`Walking ${palace.name}`}>
      {outcome ? (
        <PalaceOutcome
          outcome={outcome}
          level={rounds.level}
          places={places}
          roundSave={save}
          lastSave={lastSave}
          onRetryRound={retry}
          onRetryLast={() => keepLast(outcome.score)}
          onAgain={again}
          onEdit={onEdit}
        />
      ) : startedAt === null ? (
        <>
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">
              Stop {step + 1} of {items.length} in {palace.name}
            </p>
            <div
              role="progressbar"
              aria-label="Stops placed"
              aria-valuemin={0}
              aria-valuemax={items.length}
              aria-valuenow={step + 1}
              aria-valuetext={`Stop ${step + 1} of ${items.length}`}
              className="h-2 w-full overflow-hidden rounded-full bg-muted"
            >
              <span className="block h-full rounded-full bg-primary transition-[width] motion-reduce:transition-none" style={{ width: `${((step + 1) / items.length) * 100}%` }} />
            </div>
          </div>
          <StudyClock />
          <div key={step} ref={focusOnMount} tabIndex={-1} className="space-y-2 rounded-lg border bg-background p-4 outline-none">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Place</p>
            <h2 className="break-words text-lg font-semibold">{places[step]}</h2>
            <p className="break-words text-3xl font-bold">{items[step]}</p>
            <p className="text-sm text-muted-foreground">
              Imagine a giant {items[step]} right here. Make it move, make a noise, get in your way.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="h-11" onClick={() => setStep(step - 1)} disabled={step === 0}>
              Previous stop
            </Button>
            <Button className="h-11 flex-1 sm:flex-none" onClick={() => (step + 1 < items.length ? setStep(step + 1) : setStartedAt(performance.now()))}>
              {step + 1 < items.length ? "Next place" : "Recall the items"}
            </Button>
          </div>
        </>
      ) : (
        <form onSubmit={check} className="space-y-4" autoComplete="off">
          <h2 ref={focusOnMount} tabIndex={-1} className="font-semibold outline-none">
            Walk {palace.name} again. What is at each place?
          </h2>
          <p className="text-sm text-muted-foreground">Go in the same order. Leave a place blank if you cannot see it.</p>
          <ol className="space-y-2">
            {places.map((place, i) => (
              <li key={i} className="space-y-1">
                <Label htmlFor={`place-${i}`} className="break-words">
                  {i + 1}. {place}
                </Label>
                <Input
                  id={`place-${i}`}
                  className="h-11 text-base"
                  autoCapitalize="none"
                  value={fields[i] ?? ""}
                  onChange={(e) => setFields((old) => Object.assign([...old], { [i]: e.target.value }))}
                />
              </li>
            ))}
          </ol>
          {empty && (
            <p role="alert" className="text-sm text-destructive">
              Nothing typed yet. Press the button again to see the answers anyway.
            </p>
          )}
          <Button type="submit" className="h-11 w-full sm:w-auto">
            Check my answer
          </Button>
        </form>
      )}
      <Button variant="ghost" className="h-11" onClick={() => { clear(); onClose(); }}>
        Back to my palaces
      </Button>
    </section>
  );
}

function PalaceOutcome({
  outcome,
  level,
  places,
  roundSave,
  lastSave,
  onRetryRound,
  onRetryLast,
  onAgain,
  onEdit,
}: {
  outcome: Outcome;
  level: number;
  places: string[];
  roundSave: "saving" | "saved" | "failed";
  lastSave: LastSave;
  onRetryRound: () => void;
  onRetryLast: () => void;
  onAgain: () => void;
  onEdit: () => void;
}) {
  const { score, ms } = outcome;
  const change =
    level > outcome.level
      ? `Up to level ${level}.`
      : level < outcome.level
        ? `Down to level ${level}.`
        : `Staying at level ${level}${level === MAX_LEVEL ? ", the top level" : ""}.`;
  const busy = roundSave === "saving" || lastSave === "saving";
  return (
    <div className="space-y-4">
      <div role="status">
        <h2 ref={focusOnMount} tabIndex={-1} className="text-lg font-semibold outline-none">
          {score.correct} of {score.total} in the right place
        </h2>
        <p className="text-sm text-muted-foreground">
          Recall took {Math.max(1, Math.round(ms / 1000))}s. {change}
        </p>
      </div>
      <ol className="grid gap-2 sm:grid-cols-2">
        {score.marks.map((mark, i) => (
          <li key={i} className={`flex min-w-0 items-start gap-2 rounded-lg border p-2 ${mark.ok ? "border-border" : "border-destructive"}`}>
            {mark.ok ? <Check className="mt-0.5 size-4 shrink-0" aria-hidden="true" /> : <X className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden="true" />}
            <span className="min-w-0 break-words text-sm">
              <span className="block text-xs text-muted-foreground">
                {i + 1}. {places[i]}
              </span>
              <span className="font-medium">{mark.expected}</span>
              <span className="block text-xs text-muted-foreground">
                {mark.ok ? "Right" : mark.typed ? `Missed. You typed "${mark.typed}"` : "Missed"}
              </span>
            </span>
          </li>
        ))}
      </ol>
      {roundSave === "failed" && (
        <div role="alert" className="flex flex-wrap items-center gap-3 text-sm text-destructive">
          This round could not be saved.
          <Button variant="outline" className="h-11" onClick={onRetryRound}>
            Try saving again
          </Button>
        </div>
      )}
      {lastSave === "failed" && (
        <div role="alert" className="flex flex-wrap items-center gap-3 text-sm text-destructive">
          This walk could not be kept on the palace.
          <Button variant="outline" className="h-11" onClick={onRetryLast}>
            Try saving again
          </Button>
        </div>
      )}
      <p role="status" className="text-xs text-muted-foreground empty:hidden">
        {busy ? "Saving this walk…" : roundSave === "saved" && lastSave === "saved" ? "Saved to this palace's history." : ""}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button className="h-11" onClick={onAgain}>
          Walk again
        </Button>
        <Button variant="outline" className="h-11" onClick={onEdit}>
          Edit this palace
        </Button>
      </div>
    </div>
  );
}
