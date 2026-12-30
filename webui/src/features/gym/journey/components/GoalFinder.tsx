"use client";
// src/features/gym/journey/components/GoalFinder.tsx
/** Three quick taps that shape today's pick. Skippable, and changeable later. */
import { useEffect, useState, useTransition } from "react";
import { SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useStoredText } from "../../components/useStoredText";
import { LIMITS } from "../../types";
import { saveGymProfileAction } from "../actions";
import { FIELD_IDEAS, GOAL_LABELS, GOALS, MINUTES, type Goal, type GymProfile, type Minutes } from "../lib/profile";

const FIELD_KEY = "gym.field";

function Chip({ label, ...input }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="cursor-pointer">
      <input {...input} className="peer sr-only" />
      <span className="flex min-h-11 items-center rounded-full border bg-background px-4 text-sm select-none peer-checked:border-primary peer-checked:bg-primary peer-checked:text-primary-foreground peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2">
        {label}
      </span>
    </label>
  );
}

export function GoalFinder({ profile }: { profile: GymProfile | null }) {
  // Closed at first, so a new person gets today's exercise before any questions. Optional, not a gate.
  const [open, setOpen] = useState(false);
  const [goals, setGoals] = useState<Goal[]>(profile?.goals ?? []);
  const [field, setField] = useState(profile?.field ?? "");
  const [minutes, setMinutes] = useState<Minutes | null>(profile?.minutes ?? null);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const [, setStoredField] = useStoredText(FIELD_KEY);

  // On a new device, give the exercise screen the saved field. A field typed there wins.
  const savedField = profile?.field ?? "";
  useEffect(() => {
    try {
      if (savedField && !window.localStorage.getItem(FIELD_KEY)) setStoredField(savedField);
    } catch {
      // Storage is blocked. The field can be typed on the exercise screen.
    }
  }, [savedField, setStoredField]);

  const save = (next: GymProfile) => {
    setError("");
    startTransition(async () => {
      try {
        const result = await saveGymProfileAction(next);
        if (!result.ok) return setError(result.error);
        const value = next.field.trim();
        if (value || savedField) setStoredField(value);
        setOpen(false);
      } catch {
        setError("Could not save. Your choices are still here, so try again.");
      }
    });
  };

  const summary = [
    ...(profile?.goals.map((goal) => GOAL_LABELS[goal]) ?? []),
    profile?.field,
    profile?.minutes ? `${profile.minutes} min` : "",
  ].filter(Boolean);

  if (!open) {
    return (
      <section aria-label="Your goals" className="space-y-2 rounded-xl border bg-card p-4">
        <p className="text-sm break-words">
          {summary.length
            ? `Picked for: ${summary.join(" · ")}`
            : "Optional. Tell us what you want to grow, your field and your time, and the pick will fit you."}
        </p>
        <Button
          variant="outline"
          className="h-11 sm:h-9"
          onClick={() => {
            setGoals(profile?.goals ?? []);
            setField(profile?.field ?? "");
            setMinutes(profile?.minutes ?? null);
            setError("");
            setOpen(true);
          }}
        >
          <SlidersHorizontal aria-hidden="true" />
          {summary.length ? "Change" : "Choose my goals"}
        </Button>
      </section>
    );
  }

  return (
    <form
      aria-labelledby="gym-goals"
      className="space-y-4 rounded-xl border bg-card p-4"
      onSubmit={(event) => {
        event.preventDefault();
        save({ goals, field, minutes });
      }}
    >
      <div>
        <h2 id="gym-goals" className="font-semibold">Make it fit you</h2>
        <p className="text-sm text-muted-foreground">Optional. Tap what suits you. You can change it later.</p>
      </div>

      <fieldset>
        <legend className="mb-2 text-sm font-medium">What do you want to grow?</legend>
        <div className="flex flex-wrap gap-2">
          {GOALS.map((app) => (
            <Chip
              key={app}
              type="checkbox"
              label={GOAL_LABELS[app]}
              checked={goals.includes(app)}
              onChange={(e) => setGoals((list) => (e.target.checked ? [...list, app] : list.filter((item) => item !== app)))}
            />
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-2 text-sm font-medium">Which field?</legend>
        <div className="flex flex-wrap gap-2">
          {FIELD_IDEAS.map((idea) => (
            <Chip
              key={idea}
              type="checkbox"
              label={idea}
              checked={field === idea}
              onChange={(e) => setField(e.target.checked ? idea : "")}
            />
          ))}
        </div>
        <Input
          aria-label="Or type your own field"
          placeholder="Or type your own, e.g. pottery"
          className="mt-2 h-11"
          maxLength={LIMITS.field}
          value={field}
          onChange={(e) => setField(e.target.value)}
        />
      </fieldset>

      <fieldset>
        <legend className="mb-2 text-sm font-medium">How much time?</legend>
        <div className="flex flex-wrap gap-2">
          {MINUTES.map((value) => (
            <Chip
              key={value}
              type="radio"
              name="gym-minutes"
              label={`${value} min`}
              checked={minutes === value}
              onChange={() => setMinutes(value)}
            />
          ))}
        </div>
      </fieldset>

      <div className="flex flex-wrap gap-2">
        <Button type="submit" variant="secondary" className="h-11" disabled={pending}>
          {pending ? "Saving…" : "Save"}
        </Button>
        <Button
          type="button"
          variant="ghost"
          className="h-11"
          disabled={pending}
          // Skipping the first time is remembered. Later it only closes the panel.
          onClick={() => (profile ? setOpen(false) : save({ goals: [], field: "", minutes: null }))}
        >
          {profile ? "Cancel" : "Skip"}
        </Button>
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </form>
  );
}
