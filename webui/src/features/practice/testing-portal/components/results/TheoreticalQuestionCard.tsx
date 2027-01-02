// src/features/practice/testing-portal/components/results/TheoreticalQuestionCard.tsx
/**
 * A single theoretical question with an inline answer box (text and/or image,
 * graded by the Performance Grader) and an "Answer with AI" button that
 * produces an expert answer. The answer, grade and expert answer are saved
 * through `onSave`. An uploaded image is kept only until the page changes.
 */
"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Disclosure } from "@/features/practice/components/Disclosure";
import { Card, CardContent } from "@/components/ui/card";
import { VoiceTextarea } from "@/features/voice";
import { ChevronLeft, ChevronRight, Loader2, Sparkles } from "lucide-react";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { evaluateTheoreticalAnswerAction } from "@/features/practice/grader/actions/evaluate";
import { GraderFeedback } from "@/features/practice/grader/components/results/GraderFeedback";
import { FileUploadField } from "@/features/tools/components/FileUploadField";
import { unwrapAction } from "@/lib/action-result";
import { generateAnswerAction } from "../../actions/generateAnswer";
import { AnswerResult } from "./AnswerResult";
import { AiDataNote } from "../AiNotice";
import type { TheoreticalSaved } from "./TheoreticalResult";
import type { GradingResponse } from "@/features/practice/grader/types";
import type { AnswerResponse, AnswerFormValues, TheoreticalItem } from "../../types";

interface TheoreticalQuestionCardProps {
  index: number;
  question: TheoreticalItem;
  contextSetting: string;
  difficultyLevel: string;
  expectedLevel: string;
  /** What is already saved for this question, if anything. */
  saved?: Partial<TheoreticalSaved>;
  onSave: (patch: Partial<TheoreticalSaved>) => void;
  /** Back and Next in the one-by-one view. Omitted in the list view. */
  navigation?: { isFirst: boolean; isLast: boolean; onPrevious: () => void; onNext: () => void };
}

export function TheoreticalQuestionCard({
  index,
  question,
  contextSetting,
  difficultyLevel,
  expectedLevel,
  saved,
  onSave,
  navigation,
}: TheoreticalQuestionCardProps) {
  const answer = saved?.answer ?? "";
  const [file, setFile] = useState<File | null>(null);
  // Shown beside the answer box, not under the image field, and linked to it with aria-describedby.
  const [answerError, setAnswerError] = useState<string | null>(null);
  // Focus is returned to these buttons after "Stop waiting", because the Stop button unmounts.
  const gradeButton = useRef<HTMLButtonElement>(null);
  const aiButton = useRef<HTMLButtonElement>(null);

  const gradeTool = useToolRequest<{ answer: string; file: File | null }, GradingResponse>({
    run: async ({ answer: text, file: image }) =>
      unwrapAction(
        await evaluateTheoreticalAnswerAction({
          scenario: contextSetting,
          question_asked: question.question_text,
          target_objective: question.evaluation_criteria,
          expected_level: expectedLevel,
          user_answer_text: text,
          image,
        }),
      ),
    onSuccess: (grade) => onSave({ grade }),
  });
  const aiTool = useToolRequest<AnswerFormValues, AnswerResponse>({
    run: async (values) => unwrapAction(await generateAnswerAction(values)),
    onSuccess: (expert) => onSave({ expert }),
  });

  const askAI = () => {
    if (aiTool.isPending) return;
    aiTool.execute({
      question: question.question_text,
      context: contextSetting,
      difficulty: difficultyLevel,
      response_format: "paragraph",
      custom_instructions: "",
    });
  };

  const stopGrading = () => {
    gradeTool.cancel();
    gradeButton.current?.focus();
  };
  const stopAI = () => {
    aiTool.cancel();
    aiButton.current?.focus();
  };

  // Show only what is saved, so editing the answer (which clears the grade) also clears the feedback.
  const expertAnswer = saved?.expert;
  const grade = saved?.grade;

  return (
    <Card className="max-lg:scroll-mt-[calc(var(--navbar-height,4rem)+0.5rem)]">
      <CardContent className="space-y-3 p-5 max-sm:p-4">
        <div className="flex items-start gap-2">
          <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
            {index + 1}
          </span>
          <div className="min-w-0 flex-1 space-y-1">
            <MarkdownContent content={question.question_text} className="!prose-sm" />
            <span className="inline-block rounded-full border border-border bg-muted/40 px-2.5 py-0.5 text-xs font-medium">
              {question.focus_area}
            </span>
          </div>
        </div>

        {/* Folded, so the marking points do not give the answer away. */}
        <Disclosure className="max-lg:[&>summary]:min-h-11" title="Hint: what a great answer covers">
          <MarkdownContent content={question.evaluation_criteria} listen={false} className="text-sm" />
        </Disclosure>

        <div className="space-y-2 border-t border-border pt-3">
          <label htmlFor={`theo_answer_${index}`} className="text-sm font-medium">
            Your answer
          </label>
          <VoiceTextarea
            id={`theo_answer_${index}`}
            className="min-h-20 resize-none bg-transparent scroll-mb-40"
            placeholder="Write your answer here, then grade it against the objective."
            value={answer}
            disabled={gradeTool.isPending}
            aria-invalid={answerError ? true : undefined}
            aria-describedby={answerError ? `theo_answer_error_${index}` : undefined}
            onChange={(event) => {
              onSave({ answer: event.target.value, grade: undefined });
              if (event.target.value.trim()) setAnswerError(null);
            }}
          />
          <Disclosure className="max-lg:[&>summary]:min-h-11" title={file ? `Image attached: ${file.name}` : "Attach an image (optional)"}>
            <FileUploadField
              label="Answer image (optional)"
              htmlFor={`theo_answer_image_${index}`}
              value={file}
              onChange={(next) => {
                setFile(next);
                if (next) setAnswerError(null);
              }}
              hint="PNG, JPG, or WEBP — a handwritten answer, diagram, or screenshot. Not saved between visits."
              disabled={gradeTool.isPending}
            />
          </Disclosure>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              ref={gradeButton}
              type="button"
              size="sm"
              // aria-disabled, not disabled: a disabled button drops keyboard focus. An empty answer shows the message below.
              aria-disabled={gradeTool.isPending || undefined}
              onClick={() => {
                if (gradeTool.isPending) return;
                if (!answer.trim() && !file) {
                  setAnswerError("Write an answer or attach an image before grading.");
                  return;
                }
                setAnswerError(null);
                gradeTool.execute({ answer, file });
              }}
              className="h-11 gap-2 scroll-mb-40 max-sm:w-full lg:h-9 aria-disabled:pointer-events-none aria-disabled:opacity-50"
            >
              {gradeTool.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden />
                  Grading…
                </>
              ) : (
                "Grade my answer"
              )}
            </Button>
            {gradeTool.isPending && (
              <Button type="button" variant="outline" size="sm" className="min-h-11 max-sm:w-full lg:min-h-9" onClick={stopGrading}>
                Stop waiting
              </Button>
            )}
            <Button
              ref={aiButton}
              type="button"
              size="sm"
              variant="outline"
              className="h-11 gap-2 scroll-mb-40 max-sm:w-full lg:h-9 aria-disabled:pointer-events-none aria-disabled:opacity-50"
              aria-disabled={aiTool.isPending || undefined}
              onClick={askAI}
            >
              {aiTool.isPending ? (
                <Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden />
              ) : (
                <Sparkles className="h-4 w-4" aria-hidden />
              )}
              {aiTool.isPending ? "Writing model answer…" : "Show a model answer"}
            </Button>
            {aiTool.isPending && (
              <Button type="button" variant="outline" size="sm" className="min-h-11 max-sm:w-full lg:min-h-9" onClick={stopAI}>
                Stop waiting
              </Button>
            )}
          </div>
          <AiDataNote>
            Grading sends the question and your answer or image to an AI model. Leave out personal information.
          </AiDataNote>
          {answerError && (
            <p
              id={`theo_answer_error_${index}`}
              role="alert"
              className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
            >
              {answerError}
            </p>
          )}
          {/* Always mounted, so the result is announced when it changes. */}
          <p role="status" className="sr-only">
            {grade ? `Graded ${grade.score.toFixed(1)} out of 10.` : ""}
          </p>
          {gradeTool.error && (
            <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
              {gradeTool.error}
            </p>
          )}
          {grade && <GraderFeedback result={grade} />}
        </div>

        <div className="space-y-2 empty:hidden">
          <p role="status" className="sr-only">
            {expertAnswer ? "Expert answer ready." : ""}
          </p>
          {aiTool.error && (
            <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
              {aiTool.error}
            </p>
          )}
          {expertAnswer && <AnswerResult result={expertAnswer} />}
        </div>

        {navigation && (
          <div className="flex items-center justify-between gap-2 border-t border-border pt-3">
            <Button type="button" variant="outline" className="h-11 gap-2 lg:h-9" disabled={navigation.isFirst} onClick={navigation.onPrevious}>
              <ChevronLeft className="h-4 w-4" aria-hidden />
              Back
            </Button>
            <Button type="button" className="h-11 gap-2 lg:h-9" disabled={navigation.isLast} onClick={navigation.onNext}>
              Next
              <ChevronRight className="h-4 w-4" aria-hidden />
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
