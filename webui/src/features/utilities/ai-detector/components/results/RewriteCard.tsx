/** The rewritten text with copy, download, edit, and the list of changes. */
"use client";

import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import type { HumanizerResponse } from "../../types";

interface RewriteCardProps {
  result: HumanizerResponse;
  disabled: boolean;
  /** Puts the rewrite in the text box so the user can edit and check it. */
  onEdit: () => void;
}

export function RewriteCard({ result, disabled, onEdit }: RewriteCardProps) {
  return (
    <Card className="max-sm:py-0">
      <CardContent className="space-y-3 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold">Rewritten text</h2>
            <p className="text-xs text-muted-foreground">Written by AI. Check it still says what you mean before you use it.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <ResultActions getText={() => result.humanized_text} filename="rewritten-text" />
            <Button type="button" variant="outline" className="h-11 gap-1.5 lg:h-8" disabled={disabled} onClick={onEdit}>
              <Pencil className="h-4 w-4" aria-hidden />
              Edit in text box
            </Button>
          </div>
        </div>
        <div
          role="region"
          tabIndex={0}
          aria-label="Rewritten text"
          className="max-h-96 overflow-y-auto rounded-lg bg-muted/40 p-3 max-lg:max-h-none sm:p-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {/* pre-line keeps the single line breaks of plain text (sign-offs, verse). */}
          <MarkdownContent
            content={result.humanized_text}
            enableMath={false}
            layout="prose"
            size="compact"
            className="[&>div]:whitespace-pre-line"
          />
        </div>
        {result.changes_made.length > 0 && (
          <details className="rounded-lg border border-border">
            <summary className="flex min-h-11 cursor-pointer items-center rounded-lg px-3 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              What changed ({result.changes_made.length})
            </summary>
            <ul className="space-y-1.5 px-3 pb-3">
              {result.changes_made.map((change, index) => (
                <li key={index} className="rounded-md bg-muted/40 px-3 py-2">
                  <MarkdownContent content={change} enableMath={false} listen={false} layout="prose" size="compact" />
                </li>
              ))}
            </ul>
          </details>
        )}
      </CardContent>
    </Card>
  );
}
