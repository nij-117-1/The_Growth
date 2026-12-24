// src/features/tools/ai-detector/components/results/HumanizeResultCard.tsx
/**
 * Renders the humanize response: the rewritten text (with copy button), the
 * pass-as-human confidence meter, and the list of changes made. Children slot
 * holds the CTA advancing to the re-detect step.
 */
"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check, Copy, ListChecks } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import type { HumanizerResponse } from "../../types";
import { ScoreBar } from "./ScoreBar";

interface HumanizeResultCardProps {
  result: HumanizerResponse;
  children?: ReactNode;
}

export function HumanizeResultCard({ result, children }: HumanizeResultCardProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    },
    []
  );

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(result.humanized_text);
      setCopied(true);
      timerRef.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
      toast.error("Could not copy", { description: "Select the text and copy it manually." });
    }
  }

  return (
    <Card>
      <CardContent className="space-y-5 p-5">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold">Humanized text</h3>
            <p className="text-xs text-muted-foreground">AI-generated rewrite. Read it before you use it.</p>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={handleCopy} className="gap-1.5 h-11 sm:h-8">
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copied" : "Copy"}
          </Button>
          <span role="status" className="sr-only">
            {copied ? "Copied to clipboard" : ""}
          </span>
        </div>

        <div
          role="region"
          tabIndex={0}
          aria-label="Humanized text"
          className="max-h-80 overflow-y-auto whitespace-pre-wrap rounded-lg bg-muted/40 p-4 text-sm leading-relaxed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {result.humanized_text}
        </div>

        <ScoreBar
          value={result.confidence}
          label="Pass-as-human confidence"
          variant="confidence"
          caption="How confident the model is that this reads as human-written."
        />

        {result.changes_made.length > 0 && (
          <div className="space-y-2">
            <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              <ListChecks className="h-3.5 w-3.5 text-emerald-500" />
              Changes made
            </h4>
            <ul className="space-y-1.5">
              {result.changes_made.map((change) => (
                <li
                  key={change}
                  className="flex gap-2 rounded-lg bg-muted/40 px-3 py-2 text-sm leading-relaxed"
                >
                  <span aria-hidden className="text-muted-foreground">•</span>
                  <div className="min-w-0 flex-1">
                    <MarkdownContent content={change} enableMath={false} listen={false} />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}

        {children}
      </CardContent>
    </Card>
  );
}
