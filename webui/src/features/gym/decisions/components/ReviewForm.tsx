"use client";
/** Record what really happened for a decision that has reached its check date. */
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { reviewDecisionAction } from "../actions";
import { OUTCOME_LABELS, OUTCOMES, TEXT_MAX, type Outcome } from "../lib/decisions";

export function ReviewForm({ id, onSaved }: { id: string; onSaved: () => void }) {
  const [what, setWhat] = useState("");
  const [outcome, setOutcome] = useState<Outcome>("partly");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  return (
    <form
      className="space-y-3"
      onSubmit={(event) => {
        event.preventDefault();
        startTransition(async () => {
          const result = await reviewDecisionAction({ id, what, outcome }).catch(() => ({ ok: false as const, error: "Could not save. Your answer is still here, so try again." }));
          if (result.ok) return onSaved();
          setError(result.error);
        });
      }}
    >
      <label className="block space-y-1 text-sm font-medium">
        What really happened?
        <Textarea className="text-base" rows={2} maxLength={TEXT_MAX} value={what} onChange={(e) => setWhat(e.target.value)} />
      </label>
      <fieldset>
        <legend className="mb-1 text-sm font-medium">Compared with what you expected</legend>
        <div className="flex flex-wrap gap-2">
          {OUTCOMES.map((value) => (
            <label
              key={value}
              className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border px-3 text-sm focus-within:ring-2 focus-within:ring-ring has-checked:border-primary has-checked:bg-accent"
            >
              <input type="radio" name={`outcome-${id}`} className="accent-primary" checked={outcome === value} onChange={() => setOutcome(value)} />
              {OUTCOME_LABELS[value]}
            </label>
          ))}
        </div>
      </fieldset>
      <Button type="submit" className="h-11 w-full sm:w-auto" disabled={pending}>
        {pending ? "Saving…" : "Save what happened"}
      </Button>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </form>
  );
}
