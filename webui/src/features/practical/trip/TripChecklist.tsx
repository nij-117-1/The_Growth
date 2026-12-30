// Adopted design (design-lab, 2026-12-30). Differs on purpose: a progress bar and a "Next up" step sit above the lists so the main action is near the top on phones; each section shows its own count; the finished state says what was saved and what to do next; a failed change can be retried; "Start a new trip" disarms when focus leaves it. Layout, data and the activity-log link are unchanged.
"use client";

import { useState, useTransition, type FormEvent } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ErrorState } from "@/features/common/components/states";
import { TwoTapDelete } from "../shared/TwoTapDelete";
import { changeTripAction, type TripChange } from "./actions";
import { OWN_TITLE, SECTIONS, allItems, isComplete, nextItem, type TripState } from "./list";

const card = "space-y-1 rounded-xl border border-border bg-card p-4";

export function TripChecklist({ initial }: { initial: TripState }) {
  const [state, setState] = useState(initial);
  const [label, setLabel] = useState("");
  const [armed, setArmed] = useState(false);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState<(() => void) | null>(null);
  const [pending, start] = useTransition();
  const total = allItems(state).length;
  const ready = state.ticked.length;
  const percent = total ? Math.round((ready / total) * 100) : 0;
  const next = nextItem(state);
  const complete = isComplete(state);
  const isTicked = (id: string) => state.ticked.includes(id);

  const run = (change: TripChange, done?: () => void): void =>
    start(async () => {
      setError("");
      setRetry(null);
      const fail = (message: string) => {
        setError(message);
        setRetry(() => () => run(change, done));
      };
      try {
        const result = await changeTripAction(change);
        if (!result.ok) return fail(result.error);
        setState(result.data);
        done?.();
      } catch {
        fail("Could not save. Check your connection and try again.");
      }
    });

  const row = (item: { id: string; label: string }) => (
    <label key={item.id} className="flex min-h-11 flex-1 items-center gap-3 text-sm">
      <input type="checkbox" className="size-5 shrink-0 accent-primary" disabled={pending} checked={isTicked(item.id)} onChange={(e) => run({ type: "tick", item: item.id, on: e.target.checked })} />
      <span className="break-words">{item.label}</span>
    </label>
  );

  const add = (event: FormEvent) => {
    event.preventDefault();
    if (label.trim()) run({ type: "add", label }, () => setLabel(""));
  };

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold">Trip checklist</h1>
        <p role="status" className="text-sm text-muted-foreground">{ready} of {total} ready. Entry and safety rules differ by country: check official sources before you go.</p>
        <div role="progressbar" aria-label="Trip checklist progress" aria-valuemin={0} aria-valuemax={total} aria-valuenow={ready} aria-valuetext={`${ready} of ${total} ready`} className="h-2 overflow-hidden rounded-full bg-muted">
          <div className="h-full rounded-full bg-primary transition-[width] motion-reduce:transition-none" style={{ width: `${percent}%` }} />
        </div>
      </header>
      {error && <ErrorState message={error} onRetry={retry ?? undefined} />}
      {next && (
        <section aria-label="Next step" className="flex flex-wrap items-center gap-3 rounded-xl border border-primary/40 bg-primary/5 p-4">
          <div className="min-w-0 flex-1 basis-56 space-y-0.5">
            <p className="text-xs text-muted-foreground">Next up · {next.section}</p>
            <p className="break-words text-sm font-medium">{next.label}</p>
          </div>
          <Button type="button" className="h-11" disabled={pending} onClick={() => run({ type: "tick", item: next.id, on: true })}>Mark done</Button>
        </section>
      )}
      {complete && (
        <div className="space-y-1 rounded-xl border border-primary/40 bg-primary/5 p-4">
          <p className="font-semibold">All {total} ready. Your trip is ready to go.</p>
          <p className="text-sm text-muted-foreground">This is saved to your activity log. Start a new trip when you travel again; your own items stay.</p>
        </div>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        {SECTIONS.map((section) => {
          const done = section.items.filter((i) => isTicked(i.id)).length;
          return (
            <section key={section.title} className={card}>
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="font-semibold">{section.title}</h2>
                <span className="text-xs text-muted-foreground">{done} of {section.items.length}</span>
              </div>
              {section.items.map(row)}
            </section>
          );
        })}
        <section className={card}>
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-semibold">{OWN_TITLE}</h2>
            {state.own.length > 0 && <span className="text-xs text-muted-foreground">{state.own.filter((i) => isTicked(i.id)).length} of {state.own.length}</span>}
          </div>
          {state.own.length === 0 && <p className="text-sm text-muted-foreground">Nothing added yet. For example: “plug adapter” or “dentist reminder”.</p>}
          {state.own.map((item) => (
            <div key={item.id} className="flex flex-wrap items-center justify-between gap-2">
              {row(item)}
              <TwoTapDelete name="this item" disabled={pending} onDelete={() => run({ type: "remove", item: item.id })} />
            </div>
          ))}
          <form onSubmit={add} className="flex gap-2 pt-2">
            <Input aria-label="New item" className="h-11" maxLength={120} value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. plug adapter" />
            <Button type="submit" className="h-11" disabled={pending || !label.trim()}>Add</Button>
          </form>
        </section>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button asChild variant="outline" className="h-11"><Link href="/linguistic/roleplay">Practise lost luggage and check-in talk</Link></Button>
        <Button variant={armed ? "destructive" : "ghost"} className="h-11" disabled={pending} onBlur={() => setArmed(false)} onClick={() => (armed ? run({ type: "reset" }, () => setArmed(false)) : setArmed(true))}>
          {armed ? "Tap again to untick everything" : "Start a new trip"}
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">This checklist is shared across all your skills. It is not split by skill.</p>
    </div>
  );
}
