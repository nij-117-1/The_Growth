// src/features/learning/tutor/components/results/TutorResult.tsx
/**
 * One lesson: the explanation, the memory hook, then the tutor's question with a
 * reply box, so the student can answer it or ask for another angle.
 */
"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle2, Lightbulb, MessageCircleQuestion } from "lucide-react";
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
  /** Marks this lesson as understood. Local only. Omit when the version is not saved yet. */
  onUnderstood?: () => void;
  /** Moves the student to the question box to start a new lesson. */
  onAskNext?: () => void;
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

export function TutorResult({ result, onRegenerate, onReply, busy = false, onUnderstood, onAskNext }: TutorResultProps) {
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
            {onUnderstood &&
              (result.understood_at ? (
                <div role="status" className="flex flex-wrap items-center gap-2 rounded-md border border-border bg-background p-3 text-sm">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" aria-hidden />
                  <span className="min-w-0 flex-1">Understood. Saved with your responses.</span>
                  {/* Desktop only: on phones the page's own "Ask a new question" button goes back to the form. */}
                  {onAskNext && (
                    <Button type="button" variant="outline" className="hidden h-9 lg:inline-flex" onClick={onAskNext}>
                      Ask a new question
                    </Button>
                  )}
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
                  <Button type="button" variant="outline" className="h-11 sm:h-9" disabled={busy} onClick={onUnderstood}>
                    I get it
                  </Button>
                  <p className="min-w-0 flex-1 text-xs text-muted-foreground">
                    Marks this lesson as understood. Nothing is sent to the model.
                  </p>
                </div>
              ))}
          </section>
        )}

        <p className="text-xs text-muted-foreground">
          AI-generated. Your question, persona, settings, and replies are sent to the AI model. Check important facts against your course material.
        </p>
      </CardContent>
    </Card>
  );
}
