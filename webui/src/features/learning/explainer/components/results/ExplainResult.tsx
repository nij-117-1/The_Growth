// src/features/learning/explainer/components/results/ExplainResult.tsx
/**
 * One Quick Explain answer: the takeaway first, the explanation, then follow-ups about it.
 */
"use client";

import { useState, type FormEvent } from "react";
import { CornerDownRight, Lightbulb } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { MapThisButton } from "@/features/learning/knowledge-map/components/MapThisButton";
import { ResultCallout } from "../ResultCallout";
import { ResultActions } from "../ResultActions";
import type { ExplainResponse } from "../../types";

const QUICK_FOLLOW_UPS = [
  { label: "Simpler", question: "Explain it again in simpler words." },
  { label: "Deeper", question: "Go one level deeper into how and why it works." },
  { label: "Another example", question: "Give a different concrete example." },
];

interface ExplainResultProps {
  result: ExplainResponse;
  /** What was asked. Names the knowledge map made from this answer. */
  topic: string;
  onFollowUp: (question: string) => void;
  busy?: boolean;
}

export function ExplainResult({ result, topic, onFollowUp, busy = false }: ExplainResultProps) {
  const [question, setQuestion] = useState("");

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!question.trim() || busy) return;
    onFollowUp(question.trim());
    setQuestion("");
  }

  return (
    <div className="space-y-4">
      <ResultCallout icon={Lightbulb} title="Key takeaway" tone="success">
        <MarkdownContent content={result.key_takeaway} listen={false} layout="prose" />
      </ResultCallout>

      <MarkdownContent content={result.explanation} layout="prose" />

      <div className="flex flex-wrap items-center gap-2">
        <ResultActions
          filename="explanation"
          getText={() => `## Key takeaway\n\n${result.key_takeaway}\n\n## Explanation\n\n${result.explanation}\n`}
        />
        <MapThisButton
          source={{ module: "explainer", topic, takeaway: result.key_takeaway, body: result.explanation }}
          disabled={busy}
        />
      </div>

      <div className="space-y-2 border-l-2 border-border pl-3">
        <div className="flex flex-wrap gap-2">
          {QUICK_FOLLOW_UPS.map((item) => (
            <Button
              key={item.label}
              type="button"
              variant="secondary"
              size="sm"
              className="h-11 sm:h-11 md:h-8"
              disabled={busy}
              onClick={() => onFollowUp(item.question)}
            >
              {item.label}
            </Button>
          ))}
        </div>
        <form onSubmit={submit} className="flex gap-2">
          <Input
            aria-label="Follow-up question about this answer"
            placeholder="Ask about this answer…"
            value={question}
            maxLength={500}
            enterKeyHint="send"
            onChange={(event) => setQuestion(event.target.value)}
            className="h-11 sm:h-11 bg-transparent md:h-8"
          />
          <Button type="submit" variant="outline" className="h-11 sm:h-11 gap-1.5 md:h-9" disabled={busy || !question.trim()}>
            <CornerDownRight className="h-4 w-4" aria-hidden />
            Ask
          </Button>
        </form>
      </div>
    </div>
  );
}
