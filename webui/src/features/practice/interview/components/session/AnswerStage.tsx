// src/features/practice/interview/components/session/AnswerStage.tsx
/**
 * The question and the answer box on one screen. What the reviewer looks for stays hidden until the
 * answer is scored; only an opt-in keyword hint is offered. "Different question" is folded away.
 */
"use client";

import { useState } from "react";
import { Loader2, RotateCcw, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { Disclosure } from "@/features/practice/components/Disclosure";
import { ListenButton, VoiceTextarea } from "@/features/voice";
import { StageBadge, StageShell } from "./StageShell";
import type { QuestionGenerateResponse } from "../../types";

interface AnswerStageProps {
  question: QuestionGenerateResponse;
  answer: string;
  onAnswerChange: (answer: string) => void;
  pending: "question" | "review" | null;
  error: string | null;
  onSubmit: (answer: string) => void;
  onRegenerate: (direction?: string) => void;
}

/** One line on how to shape an answer for this kind of question. */
const ANSWER_TIPS: Partial<Record<QuestionGenerateResponse["question_type"], string>> = {
  behavioral: "Tip: tell one real story: situation, task, your action, result.",
  leadership: "Tip: tell one real story: situation, task, your action, result.",
  system_design: "Tip: state requirements first, then the design, then the trade-offs.",
  coding: "Tip: explain your approach and its complexity before the code.",
  technical: "Tip: answer directly, give an example from your work, then name a trade-off.",
};

export function AnswerStage({
  question,
  answer,
  onAnswerChange,
  pending,
  error,
  onSubmit,
  onRegenerate,
}: AnswerStageProps) {
  const [direction, setDirection] = useState("");
  const isPending = pending !== null;
  const canSubmit = answer.trim().length > 0 && !isPending;
  const tip = ANSWER_TIPS[question.question_type];

  // The text is saved with the session, so it survives a failed review or a reload.
  const handleSubmit = () => {
    if (canSubmit) onSubmit(answer.trim());
  };

  return (
    <StageShell
      step="AI question"
      label={question.topic || "Interview question"}
      error={error}
      actions={
        <Button type="button" onClick={handleSubmit} disabled={!canSubmit} className="h-11 sm:h-11 gap-1.5 lg:h-9">
          {pending === "review" ? (
            <Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden />
          ) : (
            <Send className="h-4 w-4" aria-hidden />
          )}
          Get feedback
        </Button>
      }
    >
      <div className="flex flex-wrap gap-2">
        <StageBadge>{question.question_type.replace(/_/g, " ")}</StageBadge>
        <StageBadge>{question.difficulty}</StageBadge>
      </div>
      <MarkdownContent content={question.question} listen={false} size="base" className="text-base font-medium sm:text-lg" />
      <ListenButton text={question.question} label="question" />

      <div className="space-y-1.5">
        <Label htmlFor="interview_answer">Your answer</Label>
        {tip ? <p id="interview_answer_tip" className="text-sm text-muted-foreground">{tip}</p> : null}
        <VoiceTextarea
          id="interview_answer"
          aria-describedby={tip ? "interview_answer_tip" : undefined}
          className="min-h-40 resize-y bg-transparent max-lg:scroll-mb-24"
          placeholder="Type or speak your answer as you would say it…"
          maxLength={10000}
          value={answer}
          onChange={(event) => onAnswerChange(event.target.value)}
          onKeyDown={(event) => {
            // Enter stays a newline everywhere, so a half-typed answer is never sent by accident.
            if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
              event.preventDefault();
              handleSubmit();
            }
          }}
          disabled={isPending}
        />
        <p className="hidden text-xs text-muted-foreground sm:block">Ctrl+Enter (Cmd+Enter on a Mac) submits.</p>
      </div>

      {question.expected_keywords.length > 0 ? (
        <Disclosure title="Stuck? Show a hint" className="max-lg:[&>summary]:min-h-11">
          <p className="text-muted-foreground">Try to cover: {question.expected_keywords.slice(0, 4).join(", ")}.</p>
        </Disclosure>
      ) : null}

      <Disclosure title="Want a different question?" className="max-lg:[&>summary]:min-h-11">
        <div className="space-y-1.5">
          <Label htmlFor="question_direction">What should it be about? (optional)</Label>
          <Input
            id="question_direction"
            className="md:max-lg:h-11"
            value={direction}
            onChange={(event) => setDirection(event.target.value)}
            disabled={isPending}
            placeholder="e.g. more about caching"
          />
          <p className="text-xs text-muted-foreground">Replaces this question and clears your typed answer.</p>
        </div>
        <Button
          type="button"
          variant="outline"
          className="h-11 sm:h-11 gap-1.5 lg:h-8"
          disabled={isPending}
          onClick={() => onRegenerate(direction.trim() || undefined)}
        >
          <RotateCcw className="h-4 w-4" aria-hidden />
          New question
        </Button>
      </Disclosure>
    </StageShell>
  );
}
