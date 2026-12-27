"use client";

import { useState, useTransition, type FormEvent } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TwoTapDelete } from "../shared/TwoTapDelete";
import { changeTripAction, type TripChange } from "./actions";
import { SECTIONS, allIds, type TripState } from "./list";

const card = "space-y-1 rounded-xl border border-border bg-card p-4";

export function TripChecklist({ initial }: { initial: TripState }) {
  const [state, setState] = useState(initial);
  const [label, setLabel] = useState("");
  const [armed, setArmed] = useState(false);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const total = allIds(state).length;

  const run = (change: TripChange, done?: () => void) =>
    start(async () => {
      setError("");
      try {
        const result = await changeTripAction(change);
        if (!result.ok) return setError(result.error);
        setState(result.data);
        done?.();
      } catch {
        setError("Could not save. Check your connection and try again.");
      }
    });

  const row = (item: { id: string; label: string }) => (
    <label key={item.id} className="flex min-h-11 flex-1 items-center gap-3 text-sm">
      <input type="checkbox" className="size-5 shrink-0 accent-primary" disabled={pending} checked={state.ticked.includes(item.id)} onChange={(e) => run({ type: "tick", item: item.id, on: e.target.checked })} />
      <span className="break-words">{item.label}</span>
    </label>
  );

  const add = (event: FormEvent) => {
    event.preventDefault();
    if (label.trim()) run({ type: "add", label }, () => setLabel(""));
  };

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold">Trip checklist</h1>
        <p role="status" className="text-sm text-muted-foreground">{state.ticked.length} of {total} ready. Entry and safety rules differ by country: check official sources before you go.</p>
      </header>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <div className="grid gap-4 md:grid-cols-2">
        {SECTIONS.map((section) => (
          <section key={section.title} className={card}>
            <h2 className="font-semibold">{section.title}</h2>
            {section.items.map(row)}
          </section>
        ))}
        <section className={card}>
          <h2 className="font-semibold">Your own items</h2>
          {state.own.length === 0 && <p className="text-sm text-muted-foreground">Nothing added yet. For example: “plug adapter” or “dentist reminder”.</p>}
          {state.own.map((item) => (
            <div key={item.id} className="flex flex-wrap items-center justify-between gap-2">
              {row(item)}
              <TwoTapDelete name="this item" disabled={pending} onDelete={() => run({ type: "remove", item: item.id })} />
            </div>
          ))}
          <form onSubmit={add} className="flex gap-2">
            <Input aria-label="New item" className="h-11" maxLength={120} value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. plug adapter" />
            <Button type="submit" className="h-11" disabled={pending || !label.trim()}>Add</Button>
          </form>
        </section>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button asChild variant="outline" className="h-11"><Link href="/linguistic/roleplay">Practise lost luggage and check-in talk</Link></Button>
        <Button variant={armed ? "destructive" : "ghost"} className="h-11" disabled={pending} onClick={() => (armed ? run({ type: "reset" }, () => setArmed(false)) : setArmed(true))}>
          {armed ? "Tap again to untick everything" : "Start a new trip"}
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">This checklist is shared across all your skills. It is not split by skill.</p>
    </div>
  );
}
