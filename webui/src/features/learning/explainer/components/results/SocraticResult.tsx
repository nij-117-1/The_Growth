// src/features/learning/explainer/components/results/SocraticResult.tsx
/**
 * Renders the Socratic Mentor output: the pedagogical goal as a callout, then
 * each discovery question with its cognitive challenge and a hint that can be
 * revealed on demand.
 */
"use client";

import { useState } from "react";
import { Lightbulb, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { ResultCallout } from "../ResultCallout";
import { ResultActions } from "../ResultActions";
import type { SocraticResponse, SocraticQuestion } from "../../types";

interface SocraticResultProps {
  result: SocraticResponse;
  onRegenerate?: () => void;
  busy?: boolean;
}

function socraticToMarkdown(result: SocraticResponse): string {
  const lines = ["## Pedagogical goal", "", result.pedagogical_goal, "", "## Questions", ""];
  result.questions_for_discovery.forEach((q, index) => {
    lines.push(`${index + 1}. ${q.question_text}`);
    if (q.cognitive_challenge.trim()) lines.push(`   - Challenge: ${q.cognitive_challenge}`);
    if (q.guiding_hint.trim()) lines.push(`   - Hint: ${q.guiding_hint}`);
  });
  return `${lines.join("\n")}\n`;
}

export function SocraticResult({ result, onRegenerate, busy = false }: SocraticResultProps) {
  return (
    <div className="space-y-4">
      <ResultActions
        filename="socratic-session"
        getText={() => socraticToMarkdown(result)}
        onRegenerate={onRegenerate}
        disabled={busy}
      />
      {result.pedagogical_goal.trim() !== "" && (
        <ResultCallout icon={Target} title="Pedagogical Goal" tone="info">
          <MarkdownContent content={result.pedagogical_goal} />
        </ResultCallout>
      )}

      {result.questions_for_discovery.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No questions came back. Try a different topic or more context.
        </p>
      ) : (
        result.questions_for_discovery.map((question, index) => (
          <QuestionCard key={`${question.question_text}-${index}`} number={index + 1} question={question} />
        ))
      )}
    </div>
  );
}

function QuestionCard({ number, question }: { number: number; question: SocraticQuestion }) {
  const [showHint, setShowHint] = useState(false);
  const hasHint = question.guiding_hint.trim() !== "";

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base leading-snug">
          {number}. {question.question_text}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {question.cognitive_challenge.trim() !== "" && (
          <MarkdownContent content={question.cognitive_challenge} listen={false} className="text-sm text-muted-foreground" />
        )}
        {hasHint && (
          <>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-11 sm:h-8"
              onClick={() => setShowHint((open) => !open)}
              aria-expanded={showHint}
              aria-label={`${showHint ? "Hide" : "Show"} hint for question ${number}`}
            >
              <Lightbulb className="h-4 w-4" />
              {showHint ? "Hide hint" : "Show hint"}
            </Button>
            {showHint && (
              <div className="rounded-md bg-muted p-3 text-sm">
                <MarkdownContent content={question.guiding_hint} />
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
