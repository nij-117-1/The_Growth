// src/features/learning/explainer/components/results/FeynmanResult.tsx
/**
 * One Feynman answer: the simple explanation, the metaphors, an analogy, and then the step that
 * makes the technique work: the learner explains it back and gets the gaps pointed out.
 */
"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { ResultCallout } from "../ResultCallout";
import { ResultActions } from "../ResultActions";
import { AnswerCheck } from "./AnswerCheck";
import { MessageCircleHeart } from "lucide-react";
import type { FeynmanResponse, LearnerReply } from "../../types";

interface FeynmanResultProps {
  result: FeynmanResponse;
  topic: string;
  onReply: (update: (previous: LearnerReply) => LearnerReply) => void;
  /** Explain the same topic for another age. */
  onAge: (delta: number) => void;
  canGoYounger: boolean;
  canGoOlder: boolean;
  busy?: boolean;
}

export function FeynmanResult({
  result,
  topic,
  onReply,
  onAge,
  canGoYounger,
  canGoOlder,
  busy = false,
}: FeynmanResultProps) {
  return (
    <div className="space-y-4">
      <MarkdownContent content={result.explanation} />

      {result.key_metaphors.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium">Key metaphors:</span>
          {result.key_metaphors.map((metaphor, index) => (
            <Badge key={`${metaphor}-${index}`} variant="secondary" className="h-auto whitespace-normal">
              {metaphor}
            </Badge>
          ))}
        </div>
      )}

      <ResultCallout icon={MessageCircleHeart} title="Fun analogy" tone="accent">
        <MarkdownContent content={result.fun_analogy} listen={false} layout="prose" />
      </ResultCallout>

      <div className="flex flex-wrap items-center gap-2">
        <ResultActions
          filename="feynman-explanation"
          getText={() =>
            [
              "## Simplified explanation",
              "",
              result.explanation,
              "",
              `Key metaphors: ${result.key_metaphors.join(", ")}`,
              "",
              "## Fun analogy",
              "",
              result.fun_analogy,
              "",
              ...(result.teach_back?.answer.trim() ? ["## In my own words", "", result.teach_back.answer, ""] : []),
            ].join("\n")
          }
        />
        {canGoYounger && (
          <Button type="button" variant="secondary" size="sm" className="h-11 sm:h-11 md:h-8" disabled={busy} onClick={() => onAge(-3)}>
            Even simpler
          </Button>
        )}
        {canGoOlder && (
          <Button type="button" variant="secondary" size="sm" className="h-11 sm:h-11 md:h-8" disabled={busy} onClick={() => onAge(5)}>
            For an older learner
          </Button>
        )}
      </div>

      <div className="border-t border-border pt-4">
        <AnswerCheck
          label="Your turn: explain it back in your own words"
          placeholder="Explain it as if to a friend. Where you get stuck is what to learn next."
          reply={result.teach_back}
          onChange={onReply}
          request={{
            kind: "teach-back",
            topic,
            prompt: "Explain this topic back in your own simple words.",
            reference: result.explanation.slice(0, 8000),
          }}
        />
      </div>
    </div>
  );
}
