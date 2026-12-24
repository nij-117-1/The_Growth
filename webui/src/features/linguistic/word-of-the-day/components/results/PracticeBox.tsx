/** "Now you use it": the learner writes a sentence with the word and gets short feedback. */
"use client";

import { useState, useTransition, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { wotdPracticeAction } from "../../actions/practice";
import { PRACTICE_MAX, PracticeSchema, type PracticeFeedback } from "../../types";
import { speechLang } from "@/features/voice/lib/speech-lang";
import { ListenButton } from "@/features/voice/components/ListenButton";

const VERDICTS: Record<PracticeFeedback["verdict"], string> = {
  correct: "Well used",
  almost: "Almost there",
  try_again: "Try again",
};

export function PracticeBox({ word, language }: { word: string; language?: string }) {
  const [sentence, setSentence] = useState("");
  const [feedback, setFeedback] = useState<PracticeFeedback | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function submit(event?: FormEvent) {
    event?.preventDefault();
    if (isPending) return;
    const check = PracticeSchema.safeParse({ word, sentence });
    if (!check.success) {
      setError(check.error.issues[0].message);
      return;
    }
    setError(null);
    setFeedback(null);
    startTransition(async () => {
      try {
        const result = await wotdPracticeAction({ ...check.data, target_language: language });
        if (result.ok) setFeedback(result.data);
        else setError(result.error);
      } catch {
        setError("Could not reach the server. Your sentence is kept; try again.");
      }
    });
  }

  return (
    <Card>
      <CardContent className="space-y-3 p-4 sm:p-5">
        <form onSubmit={submit} className="space-y-2" noValidate>
          <label htmlFor="wotd-practice" className="block text-base font-semibold">
            Now you use it
          </label>
          <p id="wotd-practice-hint" className="text-xs text-muted-foreground">
            Write one sentence with <span dir="auto">{word}</span>. It is sent to the AI model for feedback and is not saved.
          </p>
          <Textarea
            id="wotd-practice"
            dir="auto"
            lang={speechLang(language)}
            rows={2}
            maxLength={PRACTICE_MAX}
            value={sentence}
            readOnly={isPending}
            aria-invalid={Boolean(error)}
            aria-describedby="wotd-practice-hint"
            onChange={(event) => {
              setSentence(event.target.value);
              setFeedback(null);
              setError(null);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) submit(event);
            }}
          />
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <Button type="submit" variant="outline" className="h-11 gap-2 max-md:w-full md:h-9" disabled={isPending || !sentence.trim()}>
            {isPending && <Loader2 className="size-4 motion-safe:animate-spin" aria-hidden />}
            {isPending ? "Checking…" : "Check my sentence"}
          </Button>
        </form>
        <div role="status">
          {feedback && (
            <div className="space-y-2 rounded-lg border bg-muted/40 p-3 text-sm">
              <p className="font-semibold">{VERDICTS[feedback.verdict]}</p>
              <p dir="auto">{feedback.feedback}</p>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p dir="auto" lang={speechLang(language)} className="min-w-0 break-words text-base">
                  {feedback.corrected_sentence}
                </p>
                <ListenButton className="h-11 shrink-0 md:h-8" text={feedback.corrected_sentence} label="corrected sentence" language={language} />
              </div>
              <p className="text-xs text-muted-foreground">AI-generated feedback; it can be wrong.</p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
