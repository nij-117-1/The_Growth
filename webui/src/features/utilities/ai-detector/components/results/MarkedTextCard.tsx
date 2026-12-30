/** The checked text with the phrases the model flagged marked in place. Shown only when at least one matches. */
"use client";

import { Card, CardContent } from "@/components/ui/card";
import { countMarked, markFlaggedText } from "../../lib/highlight";

interface MarkedTextCardProps {
  text: string;
  flagged: string[];
}

export function MarkedTextCard({ text, flagged }: MarkedTextCardProps) {
  const segments = markFlaggedText(text, flagged);
  const marked = countMarked(segments);
  if (marked === 0) return null;

  return (
    <Card className="max-sm:py-0">
      <CardContent className="space-y-3 p-4 sm:p-5">
        <div>
          <h2 className="text-sm font-semibold">Your text, with flagged phrases marked</h2>
          <p className="text-xs text-muted-foreground">
            {marked} {marked === 1 ? "phrase" : "phrases"} the AI model pointed to. These are its
            notes, not proof.
          </p>
        </div>
        <div
          role="region"
          tabIndex={0}
          aria-label="Your text with flagged phrases marked"
          className="max-h-96 overflow-y-auto whitespace-pre-wrap rounded-lg bg-muted/40 p-3 text-sm leading-relaxed max-lg:max-h-none sm:p-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {segments.map((segment, index) =>
            segment.flagged ? (
              <mark
                key={index}
                className="rounded-sm bg-warning/25 px-0.5 text-foreground underline decoration-warning decoration-2 underline-offset-2"
              >
                {segment.text}
              </mark>
            ) : (
              <span key={index}>{segment.text}</span>
            ),
          )}
        </div>
      </CardContent>
    </Card>
  );
}
