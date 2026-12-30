// Adopted design (design-lab, 2026-12-30). Differs on purpose: last week's chosen change is checked first, facts from the week can be added with one tap, and the save state (unsaved, saved) sits beside the button.
// src/features/growth/components/WeeklyReviewForm.tsx
/** Last week's change, three questions for one week, and a save that says what is unsaved. Text is kept on screen when a save fails. */
"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Check, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { saveWeeklyReviewAction } from "../actions";
import { appendLine, type Highlight } from "../lib/highlights";
import { CHANGE_CHECK_OPTIONS, formatWeekDate, REVIEW_TEXT_MAX, type ChangeCheck, type WeeklyReview } from "../lib/reviews";

const QUESTIONS = [
  { key: "wentWell", label: "What went well?", placeholder: "e.g. I practised speaking three times" },
  { key: "blocked", label: "What got in the way?", placeholder: "e.g. Late meetings pushed study to midnight" },
  { key: "changeNext", label: "One change for next week", placeholder: "e.g. Study for 20 minutes before work" },
] as const;

interface Values {
  wentWell: string;
  blocked: string;
  changeNext: string;
  lastChangeDone: ChangeCheck;
}

/** The change chosen in the week before, shown so the person can say whether it happened. */
export interface LastChange {
  week: string;
  text: string;
}

function valuesOf(review: WeeklyReview | null): Values {
  return {
    wentWell: review?.wentWell ?? "",
    blocked: review?.blocked ?? "",
    changeNext: review?.changeNext ?? "",
    lastChangeDone: review?.lastChangeDone ?? "",
  };
}

const KEYS = ["wentWell", "blocked", "changeNext", "lastChangeDone"] as const;

export function WeeklyReviewForm({
  week,
  saved,
  lastChange,
  highlights,
}: {
  week: string;
  saved: WeeklyReview | null;
  lastChange: LastChange | null;
  highlights: Highlight[];
}) {
  const [values, setValues] = useState<Values>(() => valuesOf(saved));
  // What the server last accepted. The page does not reload after a save, so this tracks it here.
  const [baseline, setBaseline] = useState<Values>(() => valuesOf(saved));
  const [isSaved, setIsSaved] = useState(saved !== null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const dirty = KEYS.some((key) => values[key] !== baseline[key]);

  function update<K extends keyof Values>(key: K, value: Values[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  function addHighlight(item: Highlight) {
    const next = appendLine(values.wentWell, item.text);
    if (next === values.wentWell) {
      if (!values.wentWell.includes(item.text)) toast.error("That would go over the length limit. Shorten what you wrote first.");
      return;
    }
    update("wentWell", next);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const payload = { week, ...values };
    startTransition(async () => {
      try {
        const result = await saveWeeklyReviewAction(payload);
        if (result.ok) {
          setBaseline(values);
          setIsSaved(true);
          toast.success("Weekly review saved.");
          // Refreshes the recap and the earlier-weeks list. The text on screen is kept.
          router.refresh();
        } else {
          setError(result.error);
        }
      } catch {
        setError("Could not reach the server. Your text is still here, so try again.");
      }
    });
  }

  const status = dirty ? "Unsaved changes." : isSaved ? "Saved." : "Not saved yet.";

  return (
    <form onSubmit={submit} className="space-y-6">
      {lastChange && (
        <fieldset className="space-y-3 rounded-xl border border-border bg-card p-4">
          <legend className="px-1 text-sm font-semibold">Did you do last week&apos;s change?</legend>
          <p className="break-words text-sm">
            <span className="text-muted-foreground">Week of {formatWeekDate(lastChange.week, true)}, you chose: </span>“{lastChange.text}”
          </p>
          <div className="flex flex-wrap gap-2">
            {CHANGE_CHECK_OPTIONS.map((option) => {
              const checked = values.lastChangeDone === option.value;
              return (
                <label
                  key={option.value}
                  className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md border px-3 text-sm focus-within:ring-2 focus-within:ring-ring sm:min-h-9 ${
                    checked ? "border-primary bg-primary/10 font-medium text-foreground" : "border-border hover:bg-muted"
                  }`}
                >
                  <input
                    type="radio"
                    name="lastChangeDone"
                    value={option.value}
                    checked={checked}
                    onChange={() => update("lastChangeDone", option.value)}
                    className="size-4 accent-primary"
                  />
                  {option.label}
                </label>
              );
            })}
          </div>
        </fieldset>
      )}

      {highlights.length > 0 && (
        <section aria-labelledby="start-from-week" className="space-y-2">
          <h2 id="start-from-week" className="text-sm font-semibold">
            Start from your week
          </h2>
          <p className="text-sm text-muted-foreground">Tap a fact to add it to “What went well?”, then edit it as you like.</p>
          <div className="flex flex-wrap gap-2">
            {highlights.map((item) => {
              const added = values.wentWell.includes(item.text);
              return (
                <Button
                  key={item.id}
                  type="button"
                  variant="outline"
                  disabled={added}
                  aria-label={added ? `Already added to what went well: ${item.text}` : `Add to what went well: ${item.text}`}
                  onClick={() => addHighlight(item)}
                  className="h-auto whitespace-normal py-2 text-left sm:h-auto"
                >
                  {added ? <Check aria-hidden /> : <Plus aria-hidden />}
                  <span>{item.text}</span>
                </Button>
              );
            })}
          </div>
        </section>
      )}

      <div className="space-y-4">
        {QUESTIONS.map((question) => (
          <div key={question.key} className="space-y-1.5">
            <Label htmlFor={question.key}>{question.label}</Label>
            <Textarea
              id={question.key}
              rows={3}
              maxLength={REVIEW_TEXT_MAX}
              placeholder={question.placeholder}
              value={values[question.key]}
              onChange={(event) => update(question.key, event.target.value)}
            />
          </div>
        ))}
      </div>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending} className="h-11 w-full sm:w-auto">
          {pending ? "Saving…" : isSaved ? "Update review" : "Save review"}
        </Button>
        <p role="status" className={`text-sm ${dirty ? "font-medium text-foreground" : "text-muted-foreground"}`}>
          {status}
        </p>
      </div>
    </form>
  );
}
