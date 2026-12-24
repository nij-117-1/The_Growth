// src/features/tools/counters/components/CountdownTool.tsx
"use client";

import { useState, type FormEvent } from "react";
import { Timer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { VoiceInput } from "@/features/voice";
import { Label } from "@/components/ui/label";
import type { CounterStore } from "../hooks/useCounterStore";
import { MAX_ITEMS, NAME_MAX } from "../lib/counters";
import { durationFromParts, idleTimer } from "../lib/timer";
import { CountdownCard } from "./CountdownCard";

export function CountdownTool({ store }: { store: CounterStore }) {
  const [name, setName] = useState("");
  const [hours, setHours] = useState("");
  const [minutes, setMinutes] = useState("");
  const [seconds, setSeconds] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [added, setAdded] = useState<string | null>(null);
  const full = store.countdowns.length >= MAX_ITEMS;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (full) return;
    const durationSec = durationFromParts(hours, minutes, seconds);
    if (name.trim() === "") {
      setAdded(null);
      setError("Give the countdown a name.");
      return;
    }
    if (durationSec === null) {
      setAdded(null);
      setError("Enter a time from 1 second to 99 hours. Minutes and seconds must be 0 to 59.");
      return;
    }
    const countdownName = name.trim().slice(0, NAME_MAX);
    store.addCountdown(countdownName, durationSec);
    setName("");
    setHours("");
    setMinutes("");
    setSeconds("");
    setError(null);
    setAdded(`Added ${countdownName}.`);
  }

  const message = full ? "You have reached the limit. Delete a countdown to add another." : error;

  return (
    <div className="space-y-6">
      <form onSubmit={submit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="countdown-name">Countdown name</Label>
          <VoiceInput className="h-11 md:h-8"
            id="countdown-name"
            placeholder="e.g. Read"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={NAME_MAX}
            disabled={full}
          />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DurationField id="countdown-hours" label="Hours" placeholder="0" value={hours} onChange={setHours} disabled={full} />
          <DurationField id="countdown-minutes" label="Minutes" placeholder="25" value={minutes} onChange={setMinutes} disabled={full} />
          <DurationField id="countdown-seconds" label="Seconds" placeholder="0" value={seconds} onChange={setSeconds} disabled={full} />
        </div>
        <p className="text-xs text-muted-foreground">
          Example: 0 hours, 25 minutes, 0 seconds for a 25-minute focus block. Up to 99 hours in total.
        </p>
        <div className="space-y-1">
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
        <Button type="submit" disabled={full}>
          <Timer />
          {full ? "Limit reached" : "Add countdown"}
        </Button>
      </form>

      {store.countdowns.length === 0 ? (
        <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
          No countdowns yet. For example, &quot;Read&quot; for 25 minutes.
        </p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {store.countdowns.map((countdown) => (
            <CountdownCard
              key={countdown.id}
              countdown={countdown}
              timer={store.timers[countdown.id] ?? idleTimer(countdown.durationSec * 1000)}
              onChange={(timer) => store.setTimer(countdown.id, timer)}
              onDelete={() => store.removeCountdown(countdown.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function DurationField({
  id,
  label,
  placeholder,
  value,
  onChange,
  disabled,
}: {
  id: string;
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input className="h-11 md:h-8"
        id={id}
        inputMode="numeric"
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        maxLength={2}
        disabled={disabled}
      />
    </div>
  );
}
