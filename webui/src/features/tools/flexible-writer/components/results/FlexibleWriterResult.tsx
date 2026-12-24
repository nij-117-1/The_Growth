/**
 * Renders the Flexible Writer output: the transformed text first (it is what the user came for),
 * with Copy and "Use as input" to apply another change, then a short note on what was done.
 */
"use client";

import { useEffect, useState } from "react";
import { ArrowUpToLine, Check, Copy, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { keepLineBreaks } from "@/lib/line-breaks";
import { outputMarkdown, plainOutput } from "../../lib/output";
import type { FlexibleWriterResponse } from "../../types";

interface FlexibleWriterResultProps {
  result: FlexibleWriterResponse;
  /** Puts the output in the input field. Returns an undo, or null when the output is too long. */
  onUseAsInput: (text: string) => (() => void) | null;
}

export function FlexibleWriterResult({ result, onUseAsInput }: FlexibleWriterResultProps) {
  const [copied, setCopied] = useState(false);
  const [notice, setNotice] = useState("");
  const [undo, setUndo] = useState<(() => void) | null>(null);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(plainOutput(result.updated_data));
      setCopied(true);
      setNotice("Text copied.");
    } catch {
      setNotice("Could not copy. Use Download above instead.");
    }
  }

  function useAsInput() {
    const restore = onUseAsInput(plainOutput(result.updated_data));
    setUndo(() => restore);
    setNotice(
      restore
        ? "Moved into Your text. Change the instruction and transform again."
        : "This output is too long to use as input (20,000 characters at most).",
    );
  }

  return (
    <div className="space-y-4">
      <Card className="max-sm:py-0">
        <CardContent className="space-y-3 p-4 sm:p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-sm font-semibold">Result</h2>
            <p className="text-xs text-muted-foreground">AI-generated. Check it before you use it.</p>
          </div>
          <MarkdownContent content={keepLineBreaks(outputMarkdown(result.updated_data))} layout="prose" />
          <div className="flex flex-wrap gap-2">
            <Button type="button" className="h-11 gap-1.5 lg:h-8" variant="outline" onClick={copy}>
              {copied ? <Check className="h-4 w-4 text-success" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
              {copied ? "Copied" : "Copy text"}
            </Button>
            <Button type="button" className="h-11 gap-1.5 lg:h-8" variant="ghost" onClick={useAsInput}>
              <ArrowUpToLine className="h-4 w-4" aria-hidden />
              Use as input
            </Button>
            {undo && (
              <Button
                type="button"
                className="h-11 gap-1.5 lg:h-8"
                variant="ghost"
                onClick={() => {
                  undo();
                  setUndo(null);
                  setNotice("Your earlier text is back.");
                }}
              >
                <Undo2 className="h-4 w-4" aria-hidden />
                Undo
              </Button>
            )}
          </div>
          <p role="status" className="text-sm text-muted-foreground empty:sr-only sm:text-xs">
            {notice}
          </p>
        </CardContent>
      </Card>

      {result.answer_message.trim() && (
        <div className="rounded-lg border border-border bg-muted/40 px-4 py-3 text-sm">
          <p className="mb-1 font-medium">What changed</p>
          <MarkdownContent content={result.answer_message} layout="prose" size="compact" listen={false} />
        </div>
      )}
    </div>
  );
}
