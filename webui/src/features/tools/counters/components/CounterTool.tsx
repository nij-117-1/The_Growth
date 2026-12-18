// src/features/tools/counters/components/CounterTool.tsx
"use client";

import { useState, type FormEvent } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { VoiceInput } from "@/features/voice";
import { Label } from "@/components/ui/label";
import type { CounterStore } from "../hooks/useCounterStore";
import { MAX_ITEMS, NAME_MAX, parseTarget } from "../lib/counters";
import { CounterCard } from "./CounterCard";

export function CounterTool({ store }: { store: CounterStore }) {
  const [name, setName] = useState("");
  const [target, setTarget] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [added, setAdded] = useState<string | null>(null);
  const full = store.counters.length >= MAX_ITEMS;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (full) return;
    const parsed = parseTarget(target);
    if (name.trim() === "") {
      setAdded(null);
      setError("Give the counter a name.");
      return;
    }
    if (parsed === null) {
      setAdded(null);
      setError("Target must be a whole number from 1 to 100000.");
      return;
    }
    const counterName = name.trim().slice(0, NAME_MAX);
    store.addCounter(counterName, parsed);
    setName("");
    setTarget("");
    setError(null);
    setAdded(`Added ${counterName}.`);
  }

  const message = full ? "You have reached the limit. Delete a counter to add another." : error;

  return (
    <div className="space-y-6">
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-[1fr_10rem_auto] sm:items-end">
        <div className="space-y-2">
          <Label htmlFor="counter-name">Counter name</Label>
          <VoiceInput className="h-11 md:h-8"
            id="counter-name"
            placeholder="e.g. Drink water"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={NAME_MAX}
            disabled={full}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="counter-target">Target</Label>
          <Input className="h-11 md:h-8"
            id="counter-target"
            inputMode="numeric"
            placeholder="e.g. 8"
            value={target}
            onChange={(event) => setTarget(event.target.value)}
            maxLength={6}
            disabled={full}
          />
        </div>
        <Button type="submit" disabled={full}>
          <Plus />
          {full ? "Limit reached" : "Add counter"}
        </Button>
        <div className="sm:col-span-3 space-y-1">
          {!error && added ? (
            <p aria-live="polite" className="text-sm font-semibold text-primary">
              {added}
            </p>
          ) : null}
          {message ? (
            <p role="alert" className="text-sm text-destructive">
              {message}
            </p>
          ) : null}
        </div>
      </form>

      {store.counters.length === 0 ? (
        <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
          No counters yet. For example, &quot;Drink water&quot; with a target of 8.
        </p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {store.counters.map((counter) => (
            <CounterCard
              key={counter.id}
              counter={counter}
              onChange={(delta) => store.changeCount(counter.id, delta)}
              onReset={() => store.resetCount(counter.id)}
              onDelete={() => store.removeCounter(counter.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
