// src/features/learning/motivation/components/results/ReflectionResult.tsx
/**
 * Renders the Reflection output: the journaling prompts, each with its own copy
 * button, then the perspective shift as Markdown. The whole set still copies and
 * downloads as one Markdown document through ResultActions.
 */
"use client";

import { useEffect, useState } from "react";
import { Check, Copy } from "lucide-react";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import type { ReflectionResponse } from "../../types";
import { SaveToNotesButton } from "../SaveToNotesButton";

type CopyState = "idle" | "copied" | "failed";

function PromptCopyButton({ text, label }: { text: string; label: string }) {
  const [state, setState] = useState<CopyState>("idle");

  useEffect(() => {
    if (state === "idle") return;
    const timer = setTimeout(() => setState("idle"), 2000);
    return () => clearTimeout(timer);
  }, [state]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setState("copied");
    } catch {
      // Clipboard blocked (non-secure context). The whole set can still be downloaded.
      setState("failed");
    }
  }

  return (
    <>
      {/* Name stays fixed; the outcome is announced by the status line next to it. */}
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="size-11 shrink-0 md:size-8 max-md:size-11"
        onClick={copy}
        aria-label={label}
      >
        {state === "copied" ? (
          <Check className="h-4 w-4 text-success" aria-hidden />
        ) : (
          <Copy className="h-4 w-4" aria-hidden />
        )}
      </Button>
      <span role="status" className="sr-only">
        {state === "copied" ? "Copied" : state === "failed" ? "Copy is blocked here. Use Download instead." : ""}
      </span>
    </>
  );
}

interface ReflectionResultProps {
  result: ReflectionResponse;
  onAnswer: (index: number, text: string) => void;
  onRegenerate?: () => void;
}

export function ReflectionResult({ result, onAnswer, onRegenerate }: ReflectionResultProps) {
  const promptsMarkdown =
    result.prompts.length > 0
      ? result.prompts
          .map((prompt, index) => {
            const answer = result.answers?.[index]?.trim();
            return `${index + 1}. ${prompt}${answer ? `\n\n   ${answer.replace(/\n/g, "\n   ")}` : ""}`;
          })
          .join("\n")
      : "_No prompts returned._";

  const sections: string[] = [`## Journaling Prompts\n\n${promptsMarkdown}`];
  if (result.perspective_shift.trim()) {
    sections.push(`## Perspective Shift\n\n${result.perspective_shift}`);
  }

  const markdown = sections.join("\n\n---\n\n");

  return (
    <Card>
      <CardContent className="space-y-4 p-4 sm:p-5">
        <ResultActions getText={() => markdown} filename="reflection-prompts" onRegenerate={onRegenerate} />
        <SaveToNotesButton baseTitle="Reflection prompts" markdown={markdown} />
        <p className="text-xs text-muted-foreground">
          AI-written questions. Your answers are kept in this browser only, not in your account. To keep them on other devices, use Save to notes. Copy and Download include them too.
        </p>

        <section aria-labelledby="reflection-prompts-heading" className="space-y-2">
          <h2 id="reflection-prompts-heading" className="text-base font-semibold">
            Journaling Prompts
          </h2>
          {result.prompts.length > 0 ? (
            <ol className="space-y-2">
              {result.prompts.map((prompt, index) => (
                <li
                  key={`${index}-${prompt}`}
                  className="flex items-start gap-2 rounded-md border border-border bg-background p-3 max-md:relative max-md:flex-col max-md:items-stretch"
                >
                  <span className="pt-0.5 text-sm font-medium tabular-nums text-muted-foreground max-md:flex max-md:h-11 max-md:items-center max-md:pt-0">{index + 1}.</span>
                  <div className="min-w-0 flex-1 space-y-2 text-sm leading-relaxed max-md:flex-none">
                    <MarkdownContent content={prompt} listen={false} />
                    <Textarea
                      value={result.answers?.[index] ?? ""}
                      onChange={(event) => onAnswer(index, event.target.value)}
                      aria-label={`Your answer to question ${index + 1}`}
                      placeholder="Write freely…"
                      rows={3}
                      maxLength={5000}
                    />
                  </div>
                  <div className="contents max-md:absolute max-md:right-1.5 max-md:top-3 max-md:block">
                    <PromptCopyButton text={prompt} label={`Copy prompt ${index + 1}`} />
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-sm text-muted-foreground">No prompts returned.</p>
          )}
        </section>

        {result.perspective_shift.trim() && (
          <section aria-labelledby="reflection-perspective-heading" className="space-y-2">
            <h2 id="reflection-perspective-heading" className="text-base font-semibold">
              Perspective Shift
            </h2>
            <MarkdownContent content={result.perspective_shift} />
          </section>
        )}
      </CardContent>
    </Card>
  );
}
