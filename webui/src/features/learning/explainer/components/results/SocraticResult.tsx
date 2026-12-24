// src/features/learning/explainer/components/results/SocraticResult.tsx
/**
 * One Socratic answer: the questions, each with an optional hint and a place to answer it. The
 * goal the questions lead to stays hidden until the learner asks, so it is not given away.
 */
"use client";

import { useState } from "react";
import { Lightbulb } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { ResultActions } from "../ResultActions";
import { AnswerCheck } from "./AnswerCheck";
import type { SocraticResponse, SocraticQuestion, LearnerReply } from "../../types";

interface SocraticResultProps {
  result: SocraticResponse;
  topic: string;
  onReply: (index: number, update: (previous: LearnerReply) => LearnerReply) => void;
}

function socraticToMarkdown(result: SocraticResponse): string {
  const lines = ["## Questions", ""];
  result.questions_for_discovery.forEach((q, index) => {
    lines.push(`${index + 1}. ${q.question_text}`);
    if (q.cognitive_challenge.trim()) lines.push(`   - Challenge: ${q.cognitive_challenge}`);
    if (q.guiding_hint.trim()) lines.push(`   - Hint: ${q.guiding_hint}`);
    const answer = result.replies?.[index]?.answer.trim();
    if (answer) lines.push(`   - My answer: ${answer}`);
  });
  lines.push("", "## Where the questions lead (spoiler)", "", result.pedagogical_goal);
  return `${lines.join("\n")}\n`;
}

export function SocraticResult({ result, topic, onReply }: SocraticResultProps) {
  return (
    <div className="space-y-3">
      {result.questions_for_discovery.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No questions came back. Try a different topic or more material.
        </p>
      ) : (
        result.questions_for_discovery.map((question, index) => (
          <QuestionCard key={`${index}-${question.question_text}`} number={index + 1} question={question}>
            <AnswerCheck
              label={`Your answer to question ${index + 1}`}
              placeholder="Think it through, then write what you believe and why."
              reply={result.replies?.[index]}
              onChange={(update) => onReply(index, update)}
              request={{
                kind: "socratic",
                topic,
                prompt: question.question_text.slice(0, 2000),
                reference: result.pedagogical_goal.slice(0, 8000),
              }}
            />
          </QuestionCard>
        ))
      )}

      {result.pedagogical_goal.trim() !== "" && (
        <details className="rounded-lg border border-border p-3 text-sm">
          <summary className="flex min-h-8 max-md:min-h-11 cursor-pointer items-center rounded font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring">
            Reveal what these questions lead to (spoiler)
          </summary>
          <MarkdownContent content={result.pedagogical_goal} layout="prose" />
        </details>
      )}

      <ResultActions filename="socratic-session" getText={() => socraticToMarkdown(result)} />
    </div>
  );
}

function QuestionCard({
  number,
  question,
  children,
}: {
  number: number;
  question: SocraticQuestion;
  children: React.ReactNode;
}) {
  const [showHint, setShowHint] = useState(false);
  const hasHint = question.guiding_hint.trim() !== "";

  return (
    <Card>
      <CardContent className="space-y-3 p-4 sm:p-5">
        <div className="flex gap-2 font-semibold">
          <span>{number}.</span>
          <MarkdownContent content={question.question_text} listen={false} layout="prose" className="min-w-0 flex-1" />
        </div>
        {question.cognitive_challenge.trim() !== "" && (
          <MarkdownContent
            content={question.cognitive_challenge}
            listen={false}
            layout="prose"
            size="compact"
            className="text-muted-foreground"
          />
        )}
        {hasHint && (
          <>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-11 sm:h-11 gap-1.5 md:h-8"
              onClick={() => setShowHint((open) => !open)}
              aria-expanded={showHint}
              aria-label={`${showHint ? "Hide" : "Show"} hint for question ${number}`}
            >
              <Lightbulb className="h-4 w-4" aria-hidden />
              {showHint ? "Hide hint" : "Show hint"}
            </Button>
            {showHint && (
              <div className="rounded-md bg-muted p-3 text-sm">
                <MarkdownContent content={question.guiding_hint} layout="prose" />
              </div>
            )}
          </>
        )}
        {children}
      </CardContent>
    </Card>
  );
}
