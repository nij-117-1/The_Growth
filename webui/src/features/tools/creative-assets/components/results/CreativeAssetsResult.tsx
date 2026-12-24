/**
 * Renders the Creative Assets output: one card per suggestion with Copy, "More like this" and
 * the reason it works. Titles and subject lines also show their length.
 */
"use client";

import { useEffect, useState } from "react";
import { Check, Copy, ThumbsUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import type { CreativeAssetResponse } from "../../types";

/** Search results and inboxes cut these off, so their length matters. */
const LENGTH_MATTERS = ["SEO Titles", "Email Subject Lines"];

interface CreativeAssetsResultProps {
  result: CreativeAssetResponse;
  /** Adds a suggestion to the reference examples. Returns false when there is no room left. */
  onLike: (suggestion: string) => boolean;
}

export function CreativeAssetsResult({ result, onLike }: CreativeAssetsResultProps) {
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [notice, setNotice] = useState("");
  const showLength = LENGTH_MATTERS.includes(result.task_type ?? "");

  useEffect(() => {
    if (copiedIndex === null) return;
    const timer = setTimeout(() => setCopiedIndex(null), 2000);
    return () => clearTimeout(timer);
  }, [copiedIndex]);

  async function copy(index: number, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIndex(index);
      setNotice(`Copied “${text}”.`);
    } catch {
      setNotice("Could not copy. Use Download above instead.");
    }
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground sm:text-xs">
        AI-generated{result.task_type ? ` ${result.task_type.toLowerCase()}` : ""}. Check that a name
        or claim is free to use before you publish it.
      </p>
      <p role="status" className="break-words text-sm text-muted-foreground empty:sr-only sm:text-xs">
        {notice}
      </p>
      {result.suggestions.map((item, index) => {
        const copied = copiedIndex === index;
        return (
          <Card key={`${index}-${item.suggestion}`} className="max-sm:py-0">
            <CardContent className="space-y-2 p-4 sm:p-5">
              <h2 className="break-words text-base font-semibold">{item.suggestion}</h2>
              <div className="text-sm text-muted-foreground">
                <MarkdownContent content={item.explanation} layout="prose" size="compact" enableMath={false} listen={false} />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  aria-label={`Copy suggestion ${index + 1}: ${item.suggestion}`}
                  className="h-11 md:h-11 gap-1.5 lg:h-8"
                  onClick={() => copy(index, item.suggestion)}
                >
                  {copied ? <Check className="h-4 w-4 text-success" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
                  {copied ? "Copied" : "Copy"}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  aria-label={`More like suggestion ${index + 1}: ${item.suggestion}`}
                  className="h-11 md:h-11 gap-1.5 lg:h-8"
                  onClick={() =>
                    setNotice(
                      onLike(item.suggestion)
                        ? `Added “${item.suggestion}” to your examples. Press Regenerate for more like it.`
                        : "Your examples are full. Remove one under More options first.",
                    )
                  }
                >
                  <ThumbsUp className="h-4 w-4" aria-hidden />
                  More like this
                </Button>
                {showLength && (
                  <span className="ml-auto text-xs tabular-nums text-muted-foreground">
                    {[...item.suggestion].length} characters
                  </span>
                )}
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
