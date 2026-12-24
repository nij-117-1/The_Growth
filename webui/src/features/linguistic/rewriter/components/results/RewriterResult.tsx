// src/features/linguistic/rewriter/components/results/RewriterResult.tsx
/**
 * Rewrite output: the text first (plain, so the writer's own #, * or > are never read as
 * Markdown), then what changed and why. "Show changes" marks removed and added words.
 */
"use client";

import { useMemo, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { ListenButton } from "@/features/voice/components/ListenButton";
import { countWords, diffWords, type DiffSegment } from "../../lib/diff";
import type { RewriteOutcome } from "../../types";

const VIEWS = [
  { value: "clean", label: "Result" },
  { value: "changes", label: "Show changes" },
] as const;

const SUMMARY_CLASS =
  "flex min-h-11 cursor-pointer items-center rounded-md text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring max-md:justify-between sm:min-h-8 sm:max-md:min-h-11";

/** Phones: a flex summary has no native marker, so show that it opens. */
function Chevron() {
  return (
    <ChevronDown
      className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180 md:hidden"
      aria-hidden
    />
  );
}

function Changes({ segments }: { segments: DiffSegment[] }) {
  return (
    <>
      {segments.map((segment, index) => {
        if (segment.type === "added") {
          return (
            <ins key={index} className="rounded-sm bg-primary/15 underline decoration-primary underline-offset-4">
              {segment.text}
            </ins>
          );
        }
        if (segment.type === "removed") {
          return (
            <del key={index} className="text-muted-foreground line-through">
              {segment.text}
            </del>
          );
        }
        return <span key={index}>{segment.text}</span>;
      })}
    </>
  );
}

interface RewriterResultProps {
  result: RewriteOutcome;
  /** Copy, download, and regenerate, shown right under the text. */
  actions: ReactNode;
}

export function RewriterResult({ result, actions }: RewriterResultProps) {
  const [view, setView] = useState<(typeof VIEWS)[number]["value"]>("clean");
  const rewritten = result.rewritten_text.trim();
  const original = result.source_text?.trim() ?? "";
  const comparing = view === "changes" && original !== "";
  const segments = useMemo(
    () => (comparing ? diffWords(original, rewritten) : null),
    [comparing, original, rewritten]
  );

  const improvements = result.improvements_made
    .map((item) => item.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, "").replace(/\s*\n\s*/g, " ").trim())
    .filter(Boolean);

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="space-y-3 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold">
              Rewritten text <span className="font-normal text-muted-foreground">(AI-generated)</span>
            </h2>
            {original && (
              <div role="group" aria-label="View" className="flex rounded-lg border border-border p-0.5 max-md:w-full">
                {VIEWS.map((option) => (
                  <Button
                    key={option.value}
                    type="button"
                    size="sm"
                    variant={view === option.value ? "secondary" : "ghost"}
                    aria-pressed={view === option.value}
                    className="h-11 max-md:flex-1 sm:h-7 sm:max-md:h-11"
                    onClick={() => setView(option.value)}
                  >
                    {option.label}
                  </Button>
                ))}
              </div>
            )}
          </div>

          <p dir="auto" className="whitespace-pre-wrap break-words text-base leading-relaxed">
            {segments ? <Changes segments={segments} /> : rewritten || "The model returned no text. Try Regenerate."}
          </p>
          {comparing && (
            <p className="text-sm text-muted-foreground sm:text-xs">
              {segments
                ? "Crossed-out words were removed. Highlighted words are new."
                : "This text is too long to mark changes. Use the original below to compare."}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3">
            {actions}
            <ListenButton text={rewritten} label="rewritten text" className="h-11 sm:h-8 sm:max-md:h-11" />
          </div>

          {original && rewritten && (
            <p className="text-sm text-muted-foreground sm:text-xs">
              {countWords(original)} words before, {countWords(rewritten)} after
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-3 p-4 sm:p-5">
          <h2 className="text-sm font-semibold">What changed and why</h2>
          {improvements.length ? (
            <div dir="auto">
              <MarkdownContent
                content={improvements.map((item) => `- ${item}`).join("\n")}
                layout="prose"
                size="compact"
                listen={false}
                enableMath={false}
              />
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No changes were listed.</p>
          )}
          {result.rationale.trim() && (
            <details className="group">
              <summary className={SUMMARY_CLASS}>
                The overall approach
                <Chevron />
              </summary>
              <MarkdownContent content={result.rationale} layout="prose" size="compact" listen={false} enableMath={false} />
            </details>
          )}
          {original && (
            <details className="group">
              <summary className={SUMMARY_CLASS}>
                Original text
                <Chevron />
              </summary>
              <p dir="auto" className="whitespace-pre-wrap break-words text-sm text-muted-foreground">
                {original}
              </p>
            </details>
          )}
          <p className="border-t pt-3 text-xs text-muted-foreground">
            AI can change meaning. Check facts and names before you use it.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
