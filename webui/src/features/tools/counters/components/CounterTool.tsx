// src/features/tools/counters/components/CounterTool.tsx
"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { VoiceInput } from "@/features/voice";
import { Label } from "@/components/ui/label";
import type { CounterStore } from "../hooks/useCounterStore";
import { MAX_ITEMS, NAME_MAX, parseTarget } from "../lib/counters";
import { PERIOD_LABELS, PERIODS } from "../lib/periods";
import type { CounterPeriod } from "../types";
import { CounterCard } from "./CounterCard";

export function CounterTool({ store }: { store: CounterStore }) {
  const [name, setName] = useState("");
  const [target, setTarget] = useState("");
  const [period, setPeriod] = useState<CounterPeriod>("none");
  const [error, setError] = useState<string | null>(null);
  const [added, setAdded] = useState<string | null>(null);
  const [now, setNow] = useState(() => new Date());
  const full = store.counters.length >= MAX_ITEMS;

  // Periods roll over at midnight, Monday or the first of the month, so the view keeps time.
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(id);
  }, []);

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
    store.addCounter(counterName, parsed, period);
    setName("");
    setTarget("");
    setError(null);
    setAdded(`Added ${counterName}.`);
  }

  const message = full ? "You have reached the limit. Delete a counter to add another." : error;

  return (
    <div className="space-y-6">
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-[1fr_9rem_9rem_auto] sm:items-end">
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
          <Label htmlFor="counter-target">{period === "none" ? "Target" : "Target per period"}</Label>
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
        <div className="space-y-2">
          <Label htmlFor="counter-period">Repeats</Label>
          <select
            id="counter-period"
            value={period}
            onChange={(event) => setPeriod(event.target.value as CounterPeriod)}
            disabled={full}
            className="h-11 w-full rounded-md border bg-background px-3 text-sm text-foreground md:h-8"
          >
            {PERIODS.map((option) => (
              <option key={option} value={option}>
                {PERIOD_LABELS[option]}
              </option>
            ))}
          </select>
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
              now={now}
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
