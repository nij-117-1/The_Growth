// src/features/learning/conceptual-bridge/components/results/ConceptualBridgeResult.tsx
/**
 * Displays the conceptual bridge: structural analogy, bridging narrative,
 * insight question, the transfer-learning score, and a local answer box for the
 * learner's own answer to the insight question.
 */
"use client";

import { useId } from "react";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { VoiceTextarea } from "@/features/voice";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { Link2, BookOpen, HelpCircle, Brain, RefreshCw } from "lucide-react";
import type { BridgeResponse } from "../../types";

const ANSWER_MAX_LENGTH = 4000;

function Section({ icon: Icon, title, content }: { icon: typeof Link2; title: string; content: string }) {
  return (
    <div className="max-w-[65ch] space-y-1.5">
      <h2 className="flex items-center gap-1.5 text-sm font-semibold">
        <Icon className="h-4 w-4 text-primary" aria-hidden />
        {title}
      </h2>
      <MarkdownContent content={content} className="text-sm" />
    </div>
  );
}

export function ConceptualBridgeResult({
  result,
  onRegenerate,
  onAnswerChange,
  busy = false,
  stale = false,
}: {
  result: BridgeResponse;
  onRegenerate?: () => void;
  /** Called with the learner's answer on every change. Saved with the result. */
  onAnswerChange?: (answer: string) => void;
  busy?: boolean;
  /** True when the form has changed since this result was generated. */
  stale?: boolean;
}) {
  const answerId = useId();
  const score = result.cognitive_flexibility_score;
  const answer = result.learner_answer ?? "";
  const answerBlock = answer.trim() ? `\n\n## My answer\n\n${answer.trim()}` : "";
  const markdown = `## Structural Analogy\n\n${result.structural_analogy}\n\n## Bridging Narrative\n\n${result.bridging_narrative}\n\n## Think about this\n\n${result.insight_question}${answerBlock}\n\nCognitive flexibility: ${score} / 5\n`;
  return (
    <Card>
      <CardContent className="space-y-5 p-4 sm:p-5">
        {stale && (
          <div
            role="status"
            className="flex flex-col gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm sm:flex-row sm:items-center sm:justify-between"
          >
            <p className="font-medium">
              Inputs changed. This bridge was built from different concepts or depth.
            </p>
            {onRegenerate && (
              <Button
                type="button"
                variant="outline"
                className="h-11 gap-1.5 sm:h-8"
                onClick={onRegenerate}
                disabled={busy}
              >
                <RefreshCw className="h-4 w-4" aria-hidden />
                Regenerate
              </Button>
            )}
          </div>
        )}
        <ResultActions
          getText={() => markdown}
          filename="conceptual-bridge"
          onRegenerate={onRegenerate}
          disabled={busy}
        />
        <p className="text-xs text-muted-foreground">
          AI-generated. Your two concepts and the chosen depth are sent to your model. Check the analogy before you rely on it.
        </p>
        <div className="flex items-center gap-3 rounded-lg border border-border bg-muted/40 p-3">
          <Brain className="h-5 w-5 shrink-0 text-primary" aria-hidden />
          <div className="space-y-1">
            <p className="text-sm font-medium">Cognitive flexibility</p>
            <p className="text-xs text-muted-foreground">
              How readily this pair transfers ideas across domains (5 is high). An estimate, not a measure.
            </p>
            <div className="flex items-center gap-1.5">
              <div aria-hidden className="h-2 w-28 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary transition-all motion-reduce:transition-none"
                  style={{ width: `${(score / 5) * 100}%` }}
                />
              </div>
              <span className="text-sm font-semibold tabular-nums">{score} / 5</span>
            </div>
          </div>
        </div>
        <Section icon={Link2} title="Structural Analogy" content={result.structural_analogy} />
        <Section icon={BookOpen} title="Bridging Narrative" content={result.bridging_narrative} />
        <div className="max-w-[65ch] space-y-3">
          <div className="flex items-start gap-2 rounded-lg border border-primary/20 bg-primary/5 p-3 text-sm">
            <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
            <div className="min-w-0 font-medium">
              <span>Think about this: </span>
              <MarkdownContent content={result.insight_question} listen={false} className="inline-block align-top" />
            </div>
          </div>
          {onAnswerChange && (
            <div className="space-y-1.5">
              <Label htmlFor={answerId} className="text-sm font-medium">
                Your answer
              </Label>
              <VoiceTextarea
                id={answerId}
                value={answer}
                maxLength={ANSWER_MAX_LENGTH}
                placeholder="Write the link you see between the two concepts. Saved with this bridge. Nothing is sent to the model."
                onChange={(event) => onAnswerChange(event.target.value)}
                className="min-h-24 resize-y bg-transparent"
              />
              <p className="text-xs text-muted-foreground">
                Only you see this. It is saved with this bridge and is not sent to the model.
              </p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
