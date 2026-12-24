// src/features/practice/interview/components/session/QuestionStage.tsx
/**
 * Question step: the planned question, the reasoning behind it, and the reviewer calibration data.
 * Gate: Proceed (answer it), edit the wording, or Regenerate. Regenerate can take an optional
 * direction note, such as "more about caching", which steers the next plan.
 */
"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { VoiceTextarea, ListenButton } from "@/features/voice";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { ChevronDown, RotateCcw, StepForward } from "lucide-react";
import { cn } from "@/lib/utils";
import { StageShell, StageBadge } from "./StageShell";
import { useSyncedDraft } from "../../hooks/useSyncedDraft";
import type { QuestionGenerateResponse } from "../../types";

interface QuestionStageProps {
  question: QuestionGenerateResponse;
  isPending: boolean;
  error: string | null;
  onProceed: (question: string) => void;
  onRegenerate: (direction?: string) => void;
}

function CalibrationBlock({ title, children }: { title: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-lg border border-border bg-muted/30">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="flex min-h-11 w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm font-medium hover:bg-muted/60 sm:min-h-0"
      >
        {title}
        <ChevronDown className={cn("h-4 w-4 text-muted-foreground transition-transform", open && "rotate-180")} />
      </button>
      {open ? (
        <div className="px-3 pb-3 text-sm leading-relaxed text-muted-foreground">{children}</div>
      ) : null}
    </div>
  );
}

export function QuestionStage({
  question,
  isPending,
  error,
  onProceed,
  onRegenerate,
}: QuestionStageProps) {
  const [draft, setDraft] = useSyncedDraft(question.question);
  const [direction, setDirection] = useState("");

  return (
    <StageShell
      step="Step 1"
      label="Interview question"
      error={error}
      actions={
        <>
          <Button
            type="button"
            variant="outline"
            onClick={() => onRegenerate(direction.trim() || undefined)}
            disabled={isPending}
            className="gap-1.5 max-sm:size-11 max-sm:px-0"
            aria-label="Regenerate"
            title="Regenerate"
          >
            <RotateCcw className="h-4 w-4" />
            <span className="max-sm:sr-only">Regenerate</span>
          </Button>
          <Button
            type="button"
            onClick={() => onProceed(draft.trim() || question.question)}
            disabled={isPending || !draft.trim()}
            className="gap-1.5"
          >
            <StepForward className="h-4 w-4" />
            Proceed to answer
          </Button>
        </>
      }
    >
      <div className="flex flex-wrap gap-2">
        <StageBadge className="border-primary/30 bg-primary/5 text-primary">AI-generated</StageBadge>
        <StageBadge>{question.topic || "general"}</StageBadge>
        <StageBadge>{question.question_type.replace(/_/g, " ")}</StageBadge>
        <StageBadge>{question.difficulty}</StageBadge>
        {question.expected_keywords.slice(0, 5).map((keyword) => (
          <StageBadge key={keyword} className="border-success/30 bg-success/10 text-success">
            {keyword}
          </StageBadge>
        ))}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="question_edit">Question wording</Label>
        <VoiceTextarea
          id="question_edit"
          className="min-h-24 resize-none bg-transparent text-lg font-medium leading-relaxed"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          disabled={isPending}
        />
        <p className="text-xs text-muted-foreground">
          Edit the generated question directly, or proceed with it as written.
        </p>
        <ListenButton text={draft} label="question" />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="question_direction" className="text-sm font-medium">
          Direction for the next try (optional)
        </Label>
        <Textarea
          id="question_direction"
          rows={2}
          value={direction}
          onChange={(event) => setDirection(event.target.value)}
          disabled={isPending}
          placeholder="e.g. More about caching, and keep it shorter"
          className="resize-none"
        />
        <p className="text-xs text-muted-foreground">Used only when you press Regenerate.</p>
      </div>

      <div className="space-y-2">
        {question.plan_reasoning ? (
          <CalibrationBlock title="Why this question">
            <MarkdownContent content={question.plan_reasoning} listen={false} className="text-sm" />
            {question.focus_area ? <p className="mt-2">Focus: {question.focus_area}</p> : null}
          </CalibrationBlock>
        ) : null}
        <CalibrationBlock title="Evaluation criteria"><MarkdownContent content={question.evaluation_criteria} listen={false} className="text-sm" /></CalibrationBlock>
        {question.red_flags.length > 0 ? (
          <CalibrationBlock title={`Red flags (${question.red_flags.length})`}>
            <ul className="list-inside list-disc space-y-0.5">
              {question.red_flags.map((flag) => (
                <li key={flag}><MarkdownContent content={flag} listen={false} className="text-sm" /></li>
              ))}
            </ul>
          </CalibrationBlock>
        ) : null}
        {question.sample_strong_answer ? (
          <CalibrationBlock title="What a strong answer looks like">
            <MarkdownContent content={question.sample_strong_answer} listen={false} className="text-sm" />
          </CalibrationBlock>
        ) : null}
        {question.sample_weak_answer ? (
          <CalibrationBlock title="What a weak answer looks like">
            <MarkdownContent content={question.sample_weak_answer} listen={false} className="text-sm" />
          </CalibrationBlock>
        ) : null}
      </div>
    </StageShell>
  );
}
