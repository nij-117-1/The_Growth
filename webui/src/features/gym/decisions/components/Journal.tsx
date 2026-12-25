"use client";
/** Write a decision, come back on the date, say what really happened. */
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ConfirmButton } from "../../progress/components/ConfirmButton";
import { addDecisionAction, deleteDecisionAction, reviewDecisionAction } from "../actions";
import { isReady, OUTCOME_LABELS, OUTCOMES, SURE, TEXT_MAX, type Decision, type Outcome } from "../lib/decisions";

const EMPTY = { choice: "", options: "", expect: "", risk: "", sure: 70, followUp: "" };
const FIELDS = [
  { key: "choice", label: "What are you deciding, and what did you choose?", hint: "I will take the evening course, not the weekend one." },
  { key: "options", label: "What else could you do? (optional)", hint: "Weekend course; wait three months." },
  { key: "expect", label: "What do you expect to happen by the check date?", hint: "I attend at least 3 of the first 4 classes." },
  { key: "risk", label: "Imagine it went badly. What was the reason? (optional)", hint: "Work ran late on class days." },
] as const;

function ReviewForm({ id }: { id: string }) {
  const [what, setWhat] = useState("");
  const [outcome, setOutcome] = useState<Outcome>("partly");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  return (
    <form
      className="space-y-2 border-t pt-2"
      onSubmit={(event) => {
        event.preventDefault();
        startTransition(async () => {
          const result = await reviewDecisionAction({ id, what, outcome }).catch(() => ({ ok: false as const, error: "Could not save. Try again." }));
          setError(result.ok ? "" : result.error);
        });
      }}
    >
      <label className="block space-y-1 font-medium">
        What really happened?
        <Textarea className="text-base" value={what} maxLength={TEXT_MAX} onChange={(e) => setWhat(e.target.value)} />
      </label>
      <fieldset className="flex flex-wrap gap-2">
        <legend className="sr-only">Compared with what you expected</legend>
        {OUTCOMES.map((value) => (
          <label key={value} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border px-3 has-checked:border-primary has-checked:bg-accent">
            <input type="radio" name={`outcome-${id}`} className="accent-primary" checked={outcome === value} onChange={() => setOutcome(value)} />
            {OUTCOME_LABELS[value]}
          </label>
        ))}
      </fieldset>
      <Button type="submit" className="h-11" disabled={pending}>
        {pending ? "Saving…" : "Save what happened"}
      </Button>
      {error && <p role="alert" className="text-destructive">{error}</p>}
    </form>
  );
}

export function Journal({ decisions, today }: { decisions: Decision[]; today: string }) {
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();
  const ready = decisions.filter((d) => isReady(d, today));
  const rest = decisions.filter((d) => !isReady(d, today));

  const card = (d: Decision) => (
    <li key={d.id} className="space-y-2 rounded-xl border bg-card p-4 text-sm">
      <p className="font-medium break-words">{d.choice}</p>
      <p className="break-words">
        <span className="font-medium">Expected:</span> {d.expect} ({d.sure}% sure)
      </p>
      {d.options && <p className="text-muted-foreground break-words">Other options: {d.options}</p>}
      {d.risk && <p className="text-muted-foreground break-words">Could go wrong because: {d.risk}</p>}
      {d.result ? (
        <p className="break-words">
          <span className="font-medium">{OUTCOME_LABELS[d.result.outcome]}.</span> {d.result.what}
        </p>
      ) : (
        <p className="text-muted-foreground">Check on {d.followUp}.</p>
      )}
      {isReady(d, today) && <ReviewForm id={d.id} />}
      <ConfirmButton label="Delete" confirm="Tap again to delete this decision" action={deleteDecisionAction.bind(null, d.id)} />
    </li>
  );

  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <form
        className="space-y-3 rounded-xl border bg-card p-4"
        onSubmit={(event) => {
          event.preventDefault();
          setError("");
          setSaved(false);
          startTransition(async () => {
            const result = await addDecisionAction({ id: crypto.randomUUID(), ...form }).catch(() => ({ ok: false as const, error: "Could not save. Try again." }));
            if (!result.ok) return setError(result.error);
            setForm(EMPTY);
            setSaved(true);
          });
        }}
      >
        <h2 className="font-semibold">Write down a decision</h2>
        {FIELDS.map((field) => (
          <label key={field.key} className="block space-y-1 text-sm font-medium">
            {field.label}
            <Textarea
              className="text-base"
              rows={2}
              required={field.key === "choice" || field.key === "expect"}
              maxLength={TEXT_MAX}
              placeholder={`e.g. ${field.hint}`}
              value={form[field.key]}
              onChange={(e) => setForm({ ...form, [field.key]: e.target.value })}
            />
          </label>
        ))}
        <fieldset>
          <legend className="mb-1 text-sm font-medium">How sure are you?</legend>
          <div className="flex flex-wrap gap-2">
            {SURE.map((value) => (
              <label key={value} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border px-3 text-sm has-checked:border-primary has-checked:bg-accent">
                <input type="radio" name="sure" className="accent-primary" checked={form.sure === value} onChange={() => setForm({ ...form, sure: value })} />
                {value}%
              </label>
            ))}
          </div>
        </fieldset>
        <label className="block space-y-1 text-sm font-medium">
          When will you check what happened?
          <Input type="date" required min={today} className="h-11" value={form.followUp} onChange={(e) => setForm({ ...form, followUp: e.target.value })} />
        </label>
        <Button type="submit" className="h-11" disabled={pending}>
          {pending ? "Saving…" : "Save decision"}
        </Button>
        {saved && <p role="status" className="text-sm">Saved. It will wait here for its date.</p>}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      </form>
      <section aria-label="Your decisions" className="space-y-3">
        {ready.length > 0 && (
          <>
            <h2 className="font-semibold">Ready to check</h2>
            <ul className="space-y-3">{ready.map(card)}</ul>
          </>
        )}
        <h2 className="font-semibold">Your decisions</h2>
        {decisions.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nothing yet. Start with a small one, such as what to cook for guests or when to start a task.</p>
        ) : (
          <ul className="space-y-3">{rest.map(card)}</ul>
        )}
      </section>
    </div>
  );
}
