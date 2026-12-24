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
        className="size-11 shrink-0 sm:size-8"
        onClick={copy}
        aria-label={label}
      >
        {state === "copied" ? (
          <Check className="h-4 w-4 text-emerald-500" aria-hidden />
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

export function ReflectionResult({ result, onRegenerate }: { result: ReflectionResponse; onRegenerate?: () => void }) {
  const promptsMarkdown =
    result.prompts.length > 0
      ? result.prompts.map((prompt, index) => `${index + 1}. ${prompt}`).join("\n")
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
          AI-generated from the mood and goal you entered. Check that the prompts fit you before you write.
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
                  className="flex items-start gap-2 rounded-md border border-border bg-background p-3"
                >
                  <span className="pt-0.5 text-sm font-medium tabular-nums text-muted-foreground">{index + 1}.</span>
                  <div className="min-w-0 flex-1 text-sm leading-relaxed">
                    <MarkdownContent content={prompt} listen={false} />
                  </div>
                  <PromptCopyButton text={prompt} label={`Copy prompt ${index + 1}`} />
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
