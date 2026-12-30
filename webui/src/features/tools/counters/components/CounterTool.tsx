// src/features/tools/counters/components/CounterTool.tsx
"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { VoiceInput } from "@/features/voice";
import type { CounterStore } from "../hooks/useCounterStore";
import { MAX_ITEMS, NAME_MAX, parseTarget } from "../lib/counters";
import { COUNTER_QUICK_STARTS, unusedQuickStarts } from "../lib/quick-starts";
import { displayCount, PERIOD_LABELS, PERIODS } from "../lib/periods";
import type { Counter, CounterPeriod } from "../types";
import { CounterCard } from "./CounterCard";

export function CounterTool({ store }: { store: CounterStore }) {
  const [name, setName] = useState("");
  const [target, setTarget] = useState("");
  const [period, setPeriod] = useState<CounterPeriod>("none");
  const [error, setError] = useState<{ field: "name" | "target"; message: string } | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const full = store.counters.length >= MAX_ITEMS;
  const empty = store.counters.length === 0;
  const showForm = !full && (empty || formOpen);
  const quickStarts = unusedQuickStarts(
    COUNTER_QUICK_STARTS,
    store.counters.map((counter) => counter.name),
  );

  // Periods roll over at midnight, Monday or the first of the month, so the view keeps time.
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(id);
  }, []);

  const invalid = (field: "name" | "target") =>
    error?.field === field ? { "aria-invalid": true, "aria-describedby": "counter-error" } : {};

  function add(counterName: string, goal: number, repeats: CounterPeriod) {
    store.addCounter(counterName, goal, repeats);
    setNow(new Date());
    toast.success(`Added ${counterName}`);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = parseTarget(target);
    const fail = (field: "name" | "target", message: string) => {
      setError({ field, message });
      document.getElementById(`counter-${field}`)?.focus();
    };
    if (name.trim() === "") return fail("name", "Give the counter a name.");
    if (parsed === null) return fail("target", "Target must be a whole number from 1 to 100000.");
    add(name.trim().slice(0, NAME_MAX), parsed, period);
    setName("");
    setTarget("");
    setError(null);
    setFormOpen(false);
  }

  function reset(counter: Counter) {
    const before = displayCount(counter, new Date());
    store.resetCount(counter.id);
    toast(`Reset ${counter.name} to 0`, {
      duration: 8000,
      action: { label: "Undo", onClick: () => store.changeCount(counter.id, before) },
    });
  }

  return (
    <div className="space-y-4">
      {!empty ? (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {!showForm && !full && quickStarts.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm text-muted-foreground">Quick add:</span>
              {quickStarts.map((example) => (
                <Button
                  key={example.name}
                  variant="outline"
                  className="h-11 md:h-8"
                  onClick={() => add(example.name, example.target, example.period)}
                >
                  {example.label}
                </Button>
              ))}
            </div>
          ) : (
            <span />
          )}
          <Button
            variant={showForm ? "ghost" : "outline"}
            className="h-11 w-full sm:w-auto md:h-8"
            disabled={full}
            aria-expanded={showForm}
            onClick={() => setFormOpen((value) => !value)}
          >
            {showForm ? null : <Plus />}
            {full ? `Limit of ${MAX_ITEMS} reached` : showForm ? "Cancel" : "New counter"}
          </Button>
        </div>
      ) : null}

      {showForm ? (
        <form noValidate onChange={() => setError(null)} onSubmit={submit} className="space-y-3 rounded-xl border p-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_9rem_9rem_auto] lg:items-end">
            <div className="space-y-2">
              <Label htmlFor="counter-name">What are you counting?</Label>
              <VoiceInput
                id="counter-name"
                placeholder="e.g. Glasses of water"
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={NAME_MAX}
                {...invalid("name")}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="counter-target">Target</Label>
              <Input
                id="counter-target"
                inputMode="numeric"
                placeholder="e.g. 8"
                value={target}
                onChange={(event) => setTarget(event.target.value)}
                maxLength={6}
                {...invalid("target")}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="counter-period">Starts over</Label>
              <select
                id="counter-period"
                value={period}
                onChange={(event) => setPeriod(event.target.value as CounterPeriod)}
                className="h-11 w-full rounded-lg border border-input bg-background px-2.5 text-base text-foreground md:h-8 md:text-sm"
              >
                {PERIODS.map((option) => (
                  <option key={option} value={option}>
                    {option === "none" ? "Never" : PERIOD_LABELS[option]}
                  </option>
                ))}
              </select>
            </div>
            <Button type="submit" className="h-11 self-end md:h-8">
              <Plus />
              Add counter
            </Button>
          </div>
          {error ? (
            <p id="counter-error" role="alert" className="text-sm text-destructive">
              {error.message}
            </p>
          ) : null}
        </form>
      ) : null}

      {empty ? (
        <div className="space-y-3 rounded-xl border border-dashed p-6 text-center">
          <p className="text-sm text-muted-foreground">No counters yet. Add your own above, or start with one of these.</p>
          <div className="flex flex-col justify-center gap-2 sm:flex-row sm:flex-wrap">
            {quickStarts.map((example) => (
              <Button
                key={example.label}
                variant="outline"
                className="h-11 md:h-8"
                onClick={() => add(example.name, example.target, example.period)}
              >
                {example.label}
              </Button>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {store.counters.map((counter) => (
            <CounterCard
              key={counter.id}
              counter={counter}
              now={now}
              onChange={(delta) => store.changeCount(counter.id, delta)}
              onReset={() => reset(counter)}
              onEdit={(nextName, nextTarget) => store.editCounter(counter.id, nextName, nextTarget)}
              onDelete={() => store.removeCounter(counter.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
