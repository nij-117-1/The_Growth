// src/features/tools/creative-assets/components/results/CreativeAssetsResult.tsx
/**
 * Renders the Creative Assets output: one card per suggestion with its
 * explanation.
 */
"use client";

import { useEffect, useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import type { CreativeAssetResponse } from "../../types";

/** Copies one suggestion on its own, so the user can take the name or tag they chose. */
function CopySuggestionButton({ text, position }: { text: string; position: number }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      // Clipboard blocked (non-secure context): the full result can still be copied.
    }
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className="h-11 shrink-0 gap-1.5 px-2 sm:h-8"
      onClick={copy}
      aria-label={`Copy suggestion ${position}: ${text}`}
    >
      {copied ? <Check className="h-4 w-4 text-primary" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
      <span aria-live="polite" className="text-xs">{copied ? "Copied" : "Copy"}</span>
    </Button>
  );
}

export function CreativeAssetsResult({ result }: { result: CreativeAssetResponse }) {
  return (
    <div className="space-y-4">
      {result.suggestions.map((suggestion, index) => (
        <Card key={`${suggestion.suggestion}-${index}`}>
          <CardContent className="space-y-2 p-4 sm:p-5">
            <div className="flex items-start gap-2">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                {index + 1}
              </span>
              <h3 className="min-w-0 flex-1 break-words text-base font-semibold">{suggestion.suggestion}</h3>
              <CopySuggestionButton text={suggestion.suggestion} position={index + 1} />
            </div>
            <div className="text-sm text-muted-foreground">
              <MarkdownContent content={suggestion.explanation} enableMath={false} listen={false} />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
