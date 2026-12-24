// src/features/learning/tutor/components/results/TutorResult.tsx
/**
 * One lesson: the explanation, the memory hook, then the tutor's question with a
 * reply box, so the student can answer it or ask for another angle.
 */
"use client";

import { useState, type FormEvent } from "react";
import { Lightbulb, MessageCircleQuestion } from "lucide-react";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { VoiceTextarea } from "@/features/voice";
import type { TutorResponse } from "../../types";

const QUICK_REPLIES = [
  { label: "Explain simpler", reply: "Please explain it again in a simpler way." },
  { label: "Give an example", reply: "Please give me a concrete example." },
  { label: "Go deeper", reply: "Please go one level deeper." },
];

interface TutorResultProps {
  result: TutorResponse;
  /** Re-asks the same question as a new version. Omit when no question was stored. */
  onRegenerate?: () => void;
  /** Continues the lesson with the student's answer or request. Omit when no question was stored. */
  onReply?: (reply: string) => void;
  busy?: boolean;
}

function lessonMarkdown(result: TutorResponse): string {
  const sections: string[] = [];
  if (result.source_query) sections.push(`# ${result.source_query}`);
  if (result.source_follow_up) sections.push(`**My reply:** ${result.source_follow_up.reply}`);
  if (result.adapted_explanation.trim()) sections.push(`## Explanation\n\n${result.adapted_explanation.trim()}`);
  if (result.concept_analogy.trim()) sections.push(`## Memory hook\n\n${result.concept_analogy.trim()}`);
  if (result.tutor_feedback.trim()) sections.push(`## Your turn\n\n${result.tutor_feedback.trim()}`);
  return sections.join("\n\n");
}

export function TutorResult({ result, onRegenerate, onReply, busy = false }: TutorResultProps) {
  // Kept until the next version is shown (the parent remounts this), so a failed send loses nothing.
  const [reply, setReply] = useState("");

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (reply.trim() && !busy) onReply?.(reply.trim());
  };

  return (
    <Card>
      <CardContent className="space-y-5 p-4 sm:p-5">
        <ResultActions
          getText={() => lessonMarkdown(result)}
          filename="tutor-explanation"
          onRegenerate={onRegenerate}
          disabled={busy}
        />

        {(result.source_query || result.source_follow_up) && (
          <div className="space-y-1 border-b border-border pb-3">
            {result.source_query && <h2 className="break-words text-base font-semibold">{result.source_query}</h2>}
            {result.source_follow_up && (
              <p className="break-words text-sm text-muted-foreground">You replied: {result.source_follow_up.reply}</p>
            )}
          </div>
        )}

        <MarkdownContent content={result.adapted_explanation} layout="prose" enableMath />

        {result.concept_analogy.trim() && (
          <section className="space-y-1 rounded-lg border border-border bg-muted/50 p-3">
            <h3 className="flex items-center gap-2 text-sm font-semibold">
              <Lightbulb className="h-4 w-4 text-primary" aria-hidden />
              Memory hook
            </h3>
            <MarkdownContent content={result.concept_analogy} layout="prose" enableMath listen={false} />
          </section>
        )}

        {result.tutor_feedback.trim() && (
          <section className="space-y-3 rounded-lg border border-primary/40 bg-primary/5 p-3">
            <h3 className="flex items-center gap-2 text-sm font-semibold">
              <MessageCircleQuestion className="h-4 w-4 text-primary" aria-hidden />
              Your turn
            </h3>
            <MarkdownContent content={result.tutor_feedback} layout="prose" enableMath listen={false} />
            {onReply && (
              <form onSubmit={submit} className="space-y-2">
                <VoiceTextarea
                  value={reply}
                  onChange={(event) => setReply(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
                      event.preventDefault();
                      event.currentTarget.form?.requestSubmit();
                    }
                  }}
                  aria-label="Your answer to the tutor"
                  placeholder="Type your answer, or ask a follow-up…"
                  maxLength={2000}
                  readOnly={busy}
                  className="min-h-20 bg-background"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <Button type="submit" className="h-11 sm:h-11 max-md:w-full md:h-9" disabled={busy || !reply.trim()}>
                    Check my answer
                  </Button>
                  {QUICK_REPLIES.map((quick) => (
                    <Button
                      key={quick.label}
                      type="button"
                      variant="outline"
                      className="h-11 sm:h-11 md:h-9"
                      disabled={busy}
                      onClick={() => onReply(quick.reply)}
                    >
                      {quick.label}
                    </Button>
                  ))}
                </div>
              </form>
            )}
          </section>
        )}

        <p className="text-xs text-muted-foreground">
          AI-generated. Your question, persona, settings, and replies are sent to the AI model. Check important facts against your course material.
        </p>
      </CardContent>
    </Card>
  );
}
