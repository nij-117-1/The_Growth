// src/features/practice/interview/components/session/AnswerStage.tsx
/**
 * Stage ③ — Candidate answers: a free-text composer for the current question.
 * Submitting sends the answer to /answer/review for scoring.
 */
"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { VoiceTextarea, ListenButton } from "@/features/voice";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { Label } from "@/components/ui/label";
import { Loader2, Send } from "lucide-react";
import { StageShell } from "./StageShell";
import type { QuestionGenerateResponse } from "../../types";

interface AnswerStageProps {
  question: QuestionGenerateResponse;
  isPending: boolean;
  error: string | null;
  onSubmit: (answer: string) => void;
}

export function AnswerStage({ question, isPending, error, onSubmit }: AnswerStageProps) {
  const [answer, setAnswer] = useState("");
  const canSubmit = answer.trim().length > 0 && !isPending;

  // The text stays in the composer until the review succeeds. The stage then changes and this
  // component unmounts. If the review fails, the answer is still here to submit again.
  const handleSubmit = () => {
    if (!canSubmit) return;
    onSubmit(answer.trim());
  };

  return (
    <StageShell
      step="Step 2"
      label="Your answer"
      hint="Take your time — the reviewer scores completeness, depth, clarity and technical accuracy."
      error={error}
      actions={
        <Button type="button" onClick={handleSubmit} disabled={!canSubmit} className="h-11 gap-1.5">
          {isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Send className="h-4 w-4" />
          )}
          Submit answer
        </Button>
      }
    >
      <MarkdownContent content={question.question} listen={false} className="rounded-lg border border-border bg-muted/30 p-3 text-sm font-medium leading-relaxed" />
      <ListenButton text={question.question} label="question" />
      <div className="space-y-1.5">
        <Label htmlFor="interview_answer">Your response</Label>
        <p className="hidden text-xs text-muted-foreground sm:block">
          Enter adds a new line. Ctrl+Enter (Cmd+Enter on a Mac) submits.
        </p>
        <VoiceTextarea
          id="interview_answer"
          className="min-h-40 resize-y bg-transparent"
          placeholder="Type your answer…"
          value={answer}
          onChange={(event) => setAnswer(event.target.value)}
          onKeyDown={(event) => {
            // Enter stays a newline everywhere, so a half-typed answer is never sent by accident.
            if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
              event.preventDefault();
              handleSubmit();
            }
          }}
          disabled={isPending}
        />
      </div>
    </StageShell>
  );
}
