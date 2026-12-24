// src/features/growth/components/WeeklyReviewForm.tsx
/** Three questions for one week. Text is kept on screen when a save fails. */
"use client";

import { useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { saveWeeklyReviewAction } from "../actions";
import { REVIEW_TEXT_MAX, type WeeklyReview } from "../lib/reviews";

const QUESTIONS = [
  { key: "wentWell", label: "What went well?", placeholder: "e.g. I practised speaking three times" },
  { key: "blocked", label: "What got in the way?", placeholder: "e.g. Late meetings pushed study to midnight" },
  { key: "changeNext", label: "One change for next week", placeholder: "e.g. Study for 20 minutes before work" },
] as const;

export function WeeklyReviewForm({ week, saved }: { week: string; saved: WeeklyReview | null }) {
  const [values, setValues] = useState({
    wentWell: saved?.wentWell ?? "",
    blocked: saved?.blocked ?? "",
    changeNext: saved?.changeNext ?? "",
  });
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      try {
        const result = await saveWeeklyReviewAction({ week, ...values });
        if (result.ok) toast.success("Weekly review saved.");
        else setError(result.error);
      } catch {
        setError("Could not reach the server. Your text is still here, so try again.");
      }
    });
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {QUESTIONS.map((question) => (
        <div key={question.key} className="space-y-1.5">
          <Label htmlFor={question.key}>{question.label}</Label>
          <Textarea
            id={question.key}
            rows={3}
            maxLength={REVIEW_TEXT_MAX}
            placeholder={question.placeholder}
            value={values[question.key]}
            onChange={(event) => setValues((current) => ({ ...current, [question.key]: event.target.value }))}
          />
        </div>
      ))}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" disabled={pending} className="h-11 w-full sm:w-auto">
        {pending ? "Saving…" : saved ? "Update review" : "Save review"}
      </Button>
    </form>
  );
}
