// src/features/tools/counters/components/CountdownTool.tsx
"use client";

import { useState, type FormEvent } from "react";
import { Plus, Timer } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { VoiceInput } from "@/features/voice";
import { Label } from "@/components/ui/label";
import type { CounterStore } from "../hooks/useCounterStore";
import { MAX_ITEMS, NAME_MAX } from "../lib/counters";
import { COUNTDOWN_QUICK_STARTS, unusedQuickStarts } from "../lib/quick-starts";
import { durationFromParts, idleTimer } from "../lib/timer";
import { CountdownCard } from "./CountdownCard";

export function CountdownTool({ store, now }: { store: CounterStore; now: number }) {
  const [name, setName] = useState("");
  const [hours, setHours] = useState("");
  const [minutes, setMinutes] = useState("");
  const [seconds, setSeconds] = useState("");
  const [error, setError] = useState<{ field: "name" | "time"; message: string } | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const full = store.countdowns.length >= MAX_ITEMS;
  const empty = store.countdowns.length === 0;
  const showForm = !full && (empty || formOpen);
  const quickStarts = unusedQuickStarts(
    COUNTDOWN_QUICK_STARTS,
    store.countdowns.map((countdown) => countdown.name),
  );

  const invalid = (field: "name" | "time") =>
    error?.field === field ? { "aria-invalid": true, "aria-describedby": "countdown-error" } : {};

  function add(countdownName: string, durationSec: number) {
    store.addCountdown(countdownName, durationSec);
    toast.success(`Added ${countdownName}`);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const durationSec = durationFromParts(hours, minutes, seconds);
    const fail = (field: "name" | "time", message: string) => {
      setError({ field, message });
      document.getElementById(field === "name" ? "countdown-name" : "countdown-hours")?.focus();
    };
    if (name.trim() === "") return fail("name", "Give the countdown a name.");
    if (durationSec === null) return fail("time", "Enter a time from 1 second to 99 hours. Minutes and seconds must be 0 to 59.");
    add(name.trim().slice(0, NAME_MAX), durationSec);
    setName("");
    setHours("");
    setMinutes("");
    setSeconds("");
    setError(null);
    setFormOpen(false);
  }

  return (
    <div className="space-y-4">
      {!empty ? (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {!showForm && !full && quickStarts.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm text-muted-foreground">Quick start:</span>
              {quickStarts.map((example) => (
                <Button key={example.name} variant="outline" className="h-11 md:h-8" onClick={() => add(example.name, example.seconds)}>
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
            {full ? `Limit of ${MAX_ITEMS} reached` : showForm ? "Cancel" : "New countdown"}
          </Button>
        </div>
      ) : null}

      {showForm ? (
        <form noValidate onChange={() => setError(null)} onSubmit={submit} className="space-y-3 rounded-xl border p-4">
          <div className="grid gap-3 lg:grid-cols-[1fr_18rem_auto] lg:items-end">
            <div className="space-y-2">
              <Label htmlFor="countdown-name">Countdown name</Label>
              <VoiceInput
                id="countdown-name"
                placeholder="e.g. Read"
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={NAME_MAX}
                {...invalid("name")}
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <DurationField id="countdown-hours" label="Hours" value={hours} onChange={setHours} {...invalid("time")} />
              <DurationField id="countdown-minutes" label="Minutes" value={minutes} onChange={setMinutes} {...invalid("time")} />
              <DurationField id="countdown-seconds" label="Seconds" value={seconds} onChange={setSeconds} {...invalid("time")} />
            </div>
            <Button type="submit" className="h-11 md:h-8">
              <Timer />
              Add countdown
            </Button>
          </div>
          {error ? (
            <p id="countdown-error" role="alert" className="text-sm text-destructive">
              {error.message}
            </p>
          ) : null}
        </form>
      ) : null}

      {empty ? (
        <div className="space-y-3 rounded-xl border border-dashed p-6 text-center">
          <p className="text-sm text-muted-foreground">No countdowns yet. Add your own above, or start with one of these.</p>
          <div className="flex flex-col justify-center gap-2 sm:flex-row">
            {quickStarts.map((example) => (
              <Button key={example.name} variant="outline" className="h-11 md:h-8" onClick={() => add(example.name, example.seconds)}>
                {example.label}
              </Button>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {store.countdowns.map((countdown) => (
            <CountdownCard
              key={countdown.id}
              countdown={countdown}
              timer={store.timers[countdown.id] ?? idleTimer(countdown.durationSec * 1000)}
              now={now}
              onChange={(timer) => store.setTimer(countdown.id, timer)}
              onDelete={() => store.removeCountdown(countdown.id)}
            />
          ))}
        </div>
      )}

      <p className="text-xs text-muted-foreground">
        A countdown rings on any page while this app is open in a tab (a background tab can be late). With every tab
        closed it keeps time, and tells you when you next open the app within 12 hours.
      </p>
    </div>
  );
}

function DurationField({
  id,
  label,
  value,
  onChange,
  ...aria
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} inputMode="numeric" placeholder="0" value={value} onChange={(event) => onChange(event.target.value)} maxLength={2} {...aria} />
    </div>
  );
}
