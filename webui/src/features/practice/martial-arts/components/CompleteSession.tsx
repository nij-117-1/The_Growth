/** "I did it": effort, feel and a note. After saving, shows the completed state and what to do next. */
"use client";

import { useState, useTransition, type FormEvent } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { localDay } from "../../practice-log/lib/dates";
import { completeSessionAction } from "../actions";
import { LIMITS, type MartialArtsData, type SessionPlan } from "../types";
import { callCoach, choiceClass, errorClass, linkButtonClass } from "./shared";

const FEEL_LABELS = ["Poor", "Meh", "OK", "Good", "Great"] as const;

interface Props {
  plan: SessionPlan;
  onData: (data: MartialArtsData) => void;
  /** Called when saving failed: the session may have been removed or replaced elsewhere. */
  onStale: () => void;
}

export function CompleteSession({ plan, onData, onStale }: Props) {
  const [effort, setEffort] = useState(6);
  const [feel, setFeel] = useState(3);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (plan.completedAt) {
    return (
      <div role="status" className="rounded-2xl border border-border bg-card p-4 text-card-foreground sm:p-5">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <CheckCircle2 aria-hidden className="size-5" /> Session done
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Saved and added to your practice log. Next, check your stance with a photo, or open the technique path and mark anything whose pass test you can now do.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Link href="/practice/visual-feedback" className={linkButtonClass}>
            Check my stance with a photo
          </Link>
          <Link href="/practice/practice-log" className={linkButtonClass}>
            Open the practice log
          </Link>
        </div>
      </div>
    );
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (pending) return;
    setError(null);
    startTransition(async () => {
      const r = await callCoach(() => completeSessionAction({ planId: plan.id, effort, feel, note: note.trim() }, localDay(new Date())));
      if (r.ok) onData(r.data);
      else {
        setError(r.error);
        onStale();
      }
    });
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-2xl border border-border bg-card p-4 text-card-foreground sm:p-5">
      <h2 className="text-lg font-semibold">How did it go?</h2>
      <div className="space-y-1">
        <label htmlFor="effort" className="text-sm font-medium">
          Effort: <span className="tabular-nums">{effort} of 10</span>
        </label>
        <input id="effort" type="range" min={1} max={10} value={effort} onChange={(e) => setEffort(Number(e.target.value))} disabled={pending} className="block h-11 w-full accent-primary sm:max-w-sm" />
      </div>
      <fieldset disabled={pending}>
        <legend className="mb-2 text-sm font-medium">How did it feel?</legend>
        <div className="grid grid-cols-5 gap-2 sm:max-w-sm">
          {FEEL_LABELS.map((label, i) => (
            <label key={label} className={`${choiceClass} px-1`}>
              <input type="radio" name="feel" value={i + 1} checked={feel === i + 1} onChange={() => setFeel(i + 1)} className="sr-only" />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="space-y-1.5">
        <label htmlFor="session-note" className="text-sm font-medium">
          Note (optional)
        </label>
        <Textarea id="session-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={LIMITS.note} disabled={pending} placeholder="What felt good, what to fix next time" />
      </div>
      {error ? (
        <p role="alert" className={errorClass}>
          {error}
        </p>
      ) : null}
      <Button type="submit" className="h-11 w-full sm:h-9 sm:w-auto" disabled={pending}>
        {pending ? <Loader2 className="animate-spin motion-reduce:animate-none" /> : null}
        {pending ? "Saving your session…" : "I did it"}
      </Button>
    </form>
  );
}
