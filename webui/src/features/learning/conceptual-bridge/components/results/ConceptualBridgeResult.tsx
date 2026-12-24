// src/features/learning/conceptual-bridge/components/results/ConceptualBridgeResult.tsx
/**
 * One bridge: how the parts map, the story, where the analogy breaks, and a question the learner
 * answers and can have checked.
 */
"use client";

import { RefreshCw } from "lucide-react";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import { AnswerCheck } from "@/features/learning/explainer/components/results/AnswerCheck";
import type { LearnerReply } from "@/features/learning/explainer/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import type { BridgeResponse } from "../../types";

function Section({ title, content }: { title: string; content: string }) {
  return (
    <div className="space-y-1.5">
      <h3 className="text-sm font-semibold">{title}</h3>
      <MarkdownContent content={content} layout="prose" size="compact" />
    </div>
  );
}

export function ConceptualBridgeResult({
  result,
  topic,
  onReply,
  onAnotherAngle,
  busy = false,
}: {
  result: BridgeResponse;
  topic: string;
  onReply: (update: (previous: LearnerReply) => LearnerReply) => void;
  onAnotherAngle: () => void;
  busy?: boolean;
}) {
  const score = result.cognitive_flexibility_score;
  const answer = result.learner_answer?.trim();
  const markdown = [
    `## ${topic}`,
    `## How the parts map\n\n${result.structural_analogy}`,
    `## Story\n\n${result.bridging_narrative}`,
    result.where_it_breaks ? `## Where the analogy breaks\n\n${result.where_it_breaks}` : "",
    `## Think about this\n\n${result.insight_question}`,
    answer ? `## My answer\n\n${answer}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");

  return (
    <Card>
      <CardContent className="space-y-5 p-4 sm:p-5">
        <Section title="How the parts map" content={result.structural_analogy} />
        <Section title="The story" content={result.bridging_narrative} />
        {result.where_it_breaks && <Section title="Where the analogy breaks" content={result.where_it_breaks} />}

        <div className="space-y-3 rounded-lg border border-primary/20 bg-primary/5 p-3">
          <Section title="Think about this" content={result.insight_question} />
          <AnswerCheck
            label="Your answer"
            placeholder="Write the link you see between the two concepts."
            reply={{ answer: result.learner_answer ?? "", feedback: result.learner_feedback }}
            onChange={onReply}
            request={{
              kind: "bridge",
              topic,
              prompt: result.insight_question.slice(0, 2000),
              reference: result.structural_analogy.slice(0, 8000),
            }}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ResultActions getText={() => `${markdown}\n`} filename="conceptual-bridge" />
          <Button type="button" variant="secondary" size="sm" className="h-11 sm:h-11 gap-1.5 md:h-8" disabled={busy} onClick={onAnotherAngle}>
            <RefreshCw className="h-4 w-4" aria-hidden />
            Another angle
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          AI-generated, so check it before you rely on it. Transfer potential of this pair: {score} of 5 (an estimate).
        </p>
      </CardContent>
    </Card>
  );
}
