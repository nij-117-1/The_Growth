/** "Anything hurting today?" plus minutes, then make today's session. Inputs survive errors. */
"use client";

import { useState, useTransition, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { localDay } from "../../practice-log/lib/dates";
import { makeSessionAction } from "../actions";
import { hasRedFlag, RED_FLAG_MESSAGE, SHARP_PAIN_MESSAGE } from "../lib/plan";
import { LIMITS, PAIN_LEVELS, SESSION_MINUTES, type MartialArtsData, type PainLevel } from "../types";
import { callCoach, choiceClass, errorClass, REST_MESSAGE } from "./shared";

interface Props {
  disabled: boolean;
  /** True when a session for today already exists. */
  replacing: boolean;
  /** True when that session is not done yet: sharp pain then withdraws it. */
  unfinished: boolean;
  /** Called after an unfinished session was withdrawn, to reload. */
  onWithdrawn: () => void;
  /** Called when a request with pain failed: the server may already have removed the session. */
  onStale: () => void;
  onData: (data: MartialArtsData) => void;
  onCancel?: () => void;
}

export function SessionCheckIn({ disabled, replacing, unfinished, onWithdrawn, onStale, onData, onCancel }: Props) {
  const [pain, setPain] = useState<PainLevel>("none");
  const [painWhere, setPainWhere] = useState("");
  const [minutes, setMinutes] = useState<number>(SESSION_MINUTES[1]);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [symptoms, setSymptoms] = useState(false);
  const redFlag = symptoms || (pain !== "none" && hasRedFlag(painWhere));
  const sharp = pain === "sharp" || redFlag;

  function submit(event: FormEvent) {
    event.preventDefault();
    if ((sharp && !unfinished) || pending) return;
    setError(null);
    startTransition(async () => {
      const r = await callCoach(() => makeSessionAction({ pain, painWhere: pain === "none" ? "" : painWhere.trim(), minutes, redFlag }, localDay(new Date())));
      if (r.ok) onData(r.data);
      // The server refuses sharp pain and withdraws the unfinished plan; the rest message is already on screen.
      else if (sharp && (r.error === SHARP_PAIN_MESSAGE || r.error === RED_FLAG_MESSAGE)) onWithdrawn();
      else {
        setError(r.error);
        if (pain !== "none" && unfinished) onStale();
      }
    });
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-2xl border border-border bg-card p-4 text-card-foreground sm:p-5">
      <h2 className="text-lg font-semibold">{replacing ? "Make a new session" : "Today's session"}</h2>

      <fieldset disabled={pending} className="space-y-2">
        <legend className="mb-2 text-sm font-medium">Anything hurting today?</legend>
        <div className="grid grid-cols-3 gap-2 sm:max-w-sm">
          {PAIN_LEVELS.map((level) => (
            <label key={level} className={choiceClass}>
              <input type="radio" name="pain" value={level} checked={pain === level} onChange={() => setPain(level)} className="sr-only" />
              {level}
            </label>
          ))}
        </div>
      </fieldset>

      {pain !== "none" ? (
        <div className="space-y-1.5">
          <label htmlFor="pain-where" className="text-sm font-medium">
            Where does it hurt?
          </label>
          <Input id="pain-where" value={painWhere} onChange={(e) => setPainWhere(e.target.value)} maxLength={LIMITS.painWhere} disabled={pending} placeholder="For example: right wrist" className="h-11 sm:h-9 sm:max-w-sm" />
        </div>
      ) : null}

      <label className="flex min-h-11 items-center gap-2 text-sm">
        <input type="checkbox" checked={symptoms} onChange={(e) => setSymptoms(e.target.checked)} disabled={pending} className="size-5 shrink-0" />
        Chest pain, dizziness, fainting, breathlessness or a recent knock to the head
      </label>

      {sharp ? (
        <p role="alert" className={errorClass}>
          {redFlag ? RED_FLAG_MESSAGE : REST_MESSAGE}
        </p>
      ) : (
        <fieldset disabled={pending}>
          <legend className="mb-2 text-sm font-medium">Minutes</legend>
          <div className="grid grid-cols-4 gap-2 sm:max-w-sm">
            {SESSION_MINUTES.map((m) => (
              <label key={m} className={choiceClass}>
                <input type="radio" name="minutes" value={m} checked={minutes === m} onChange={() => setMinutes(m)} className="sr-only" />
                {m}
                <span className="sr-only"> minutes</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {error ? (
        <p role="alert" className={errorClass}>
          {error}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" className="h-11 w-full sm:h-9 sm:w-auto" disabled={(sharp && !unfinished) || pending || disabled}>
          {pending ? <Loader2 className="animate-spin motion-reduce:animate-none" /> : null}
          {sharp && unfinished ? (pending ? "Removing the session…" : "Remove today's session and rest") : pending ? "Making your session…" : "Make today's session"}
        </Button>
        {onCancel ? (
          <Button type="button" variant="ghost" className="h-11 w-full sm:h-9 sm:w-auto" onClick={onCancel} disabled={pending}>
            Keep the current session
          </Button>
        ) : null}
      </div>
      {pending && !sharp ? (
        <p role="status" className="text-sm text-muted-foreground">
          Planning your warm-up, rounds and cool-down…
        </p>
      ) : null}
      <p className="text-xs text-muted-foreground">
        The session is written by AI. It receives your pain answer, minutes, technique progress, recent practice log entries for this subject (including notes), and your subject profile, including any injuries listed there.
      </p>
    </form>
  );
}
