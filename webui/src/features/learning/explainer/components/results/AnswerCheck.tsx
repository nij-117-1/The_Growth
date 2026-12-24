// src/features/learning/explainer/components/results/AnswerCheck.tsx
/**
 * "Your turn" box under an answer: the learner writes in their own words and can ask for feedback.
 * The text and the feedback are saved with the result through `onChange`.
 */
"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import { Loader2, MessageSquareCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { VoiceTextarea } from "@/features/voice";
import { checkAnswerAction } from "../../actions/check";
import type { AnswerCheckRequest, LearnerReply } from "../../types";

const MAX_LENGTH = 4000;
const SAVE_DELAY_MS = 600;

interface AnswerCheckProps {
  label: string;
  placeholder: string;
  reply?: LearnerReply;
  /** Saves the reply. Takes an updater so late feedback never overwrites newer typing. */
  onChange: (update: (previous: LearnerReply) => LearnerReply) => void;
  /** Everything the check needs except the learner's answer. */
  request: Omit<AnswerCheckRequest, "answer">;
}

export function AnswerCheck({ label, placeholder, reply, onChange, request }: AnswerCheckProps) {
  const id = useId();
  const [answer, setAnswer] = useState(reply?.answer ?? "");
  const [error, setError] = useState<string | null>(null);
  const [isChecking, startTransition] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    []
  );

  // Typing stays local; the thread is only rewritten after a pause or on blur.
  function save(value: string) {
    if (timer.current) clearTimeout(timer.current);
    if (value === (reply?.answer ?? "")) return;
    onChange((previous) => ({ ...previous, answer: value }));
  }

  function type(value: string) {
    setAnswer(value);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => save(value), SAVE_DELAY_MS);
  }

  function check() {
    save(answer);
    setError(null);
    startTransition(async () => {
      try {
        const result = await checkAnswerAction({ ...request, answer });
        if (result.ok) onChange((previous) => ({ ...previous, feedback: result.data }));
        else setError(result.error);
      } catch {
        setError("Could not reach the server. Your answer is kept; try again.");
      }
    });
  }

  const feedback = reply?.feedback;

  return (
    <div className="space-y-2">
      <Label htmlFor={id} className="text-sm font-medium">
        {label}
      </Label>
      <VoiceTextarea
        id={id}
        value={answer}
        maxLength={MAX_LENGTH}
        placeholder={placeholder}
        onChange={(event) => type(event.target.value)}
        onBlur={() => save(answer)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && (event.ctrlKey || event.metaKey) && answer.trim() && !isChecking) check();
        }}
        className="min-h-20 resize-y bg-transparent"
      />
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-11 sm:h-11 gap-1.5 md:h-8"
          onClick={check}
          disabled={!answer.trim() || isChecking}
        >
          {isChecking ? (
            <Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden />
          ) : (
            <MessageSquareCheck className="h-4 w-4" aria-hidden />
          )}
          {isChecking ? "Checking…" : feedback ? "Check again" : "Check my answer"}
        </Button>
        <p className="text-xs text-muted-foreground">Checking sends your answer to the AI model.</p>
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div role="status">
        {feedback && (
          <dl className="space-y-2 rounded-md bg-muted p-3 text-sm">
            {(
              [
                ["What works", feedback.what_works],
                ["What to look at", feedback.what_is_missing],
                ["Think further", feedback.next_question],
              ] as const
            ).map(([title, text]) => (
              <div key={title}>
                <dt className="font-semibold">{title}</dt>
                <dd>
                  <MarkdownContent content={text} listen={false} layout="prose" size="compact" />
                </dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </div>
  );
}
