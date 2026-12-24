// src/features/linguistic/idioms/components/practice/IdiomPractice.tsx
/**
 * "Use it yourself" panel: the learner writes a sentence with the idiom and
 * gets feedback plus a natural version.
 */
"use client";

import { useState, type FormEvent } from "react";
import { AlertTriangle, CheckCircle2, Lightbulb, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { TextareaField } from "@/features/learning/explainer/components/fields";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { idiomPracticeAction } from "../../actions/practice";
import {
  IdiomPracticeFormSchema,
  type IdiomPracticeFormValues,
  type IdiomPracticeResponse,
  type IdiomResponse,
} from "../../types";

interface IdiomPracticeProps {
  idiom: IdiomResponse;
}

export function IdiomPractice({ idiom }: IdiomPracticeProps) {
  const [sentence, setSentence] = useState("");
  const [inputError, setInputError] = useState<string | null>(null);
  const tool = useToolRequest<IdiomPracticeFormValues, IdiomPracticeResponse>({
    run: idiomPracticeAction,
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const payload = {
      idiom_in_target_language: idiom.idiom_in_target_language,
      figurative_meaning: idiom.figurative_meaning,
      user_sentence: sentence,
    };
    const check = IdiomPracticeFormSchema.safeParse(payload);
    if (!check.success) {
      setInputError(check.error.issues[0]?.message ?? "Check your sentence and try again.");
      return;
    }
    setInputError(null);
    tool.execute(check.data);
  }

  const feedback = tool.data;

  return (
    <Card>
      <CardContent className="space-y-4 p-5">
        <div>
          <h2 className="text-base font-semibold">Use it yourself</h2>
          <p className="text-sm text-muted-foreground">{idiom.practice_prompt}</p>
        </div>

        <form onSubmit={submit} className="space-y-3">
          <TextareaField
            label="Your sentence"
            htmlFor="idiom_practice_sentence"
            placeholder="Write one sentence that uses the idiom…"
            value={sentence}
            onChange={(event) => {
              setSentence(event.target.value);
              // Feedback is about the previous sentence, so drop it once the learner edits.
              if (!tool.isPending) tool.reset();
            }}
            disabled={tool.isPending}
            error={inputError ?? undefined}
            hint="Write in the language you are learning. Ctrl or ⌘ + Enter to check. Your sentence is sent to an AI model."
          />
          {tool.error && (
            <div role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{tool.error}</span>
            </div>
          )}
          <span role="status" className="sr-only">
            {tool.isPending ? "Checking your sentence" : ""}
          </span>
          <Button type="submit" className="h-11 gap-2 lg:h-8" disabled={tool.isPending}>
            {tool.isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
                Checking…
              </>
            ) : (
              "Check my sentence"
            )}
          </Button>
        </form>

        {feedback && (
          <div role="status" aria-live="polite" className="space-y-3 rounded-lg border bg-muted/40 p-4">
            <p className="flex items-center gap-2 font-medium">
              {feedback.uses_idiom_correctly ? (
                <CheckCircle2 className="h-4 w-4 text-primary" aria-hidden="true" />
              ) : (
                <Lightbulb className="h-4 w-4 text-primary" aria-hidden="true" />
              )}
              {feedback.uses_idiom_correctly ? "You used it well" : "Close — here is a tweak"}
            </p>
            {feedback.feedback && (
              <MarkdownContent content={feedback.feedback} listen={false} size="compact" className="text-sm" />
            )}
            {feedback.improved_sentence && (
              <div>
                <p className="text-xs font-medium uppercase text-muted-foreground">Natural version</p>
                <p className="text-sm">{feedback.improved_sentence}</p>
              </div>
            )}
            <p className="text-xs text-muted-foreground">AI feedback. Confirm with a native speaker if unsure.</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
