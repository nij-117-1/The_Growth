/** Plain explanation of code that cannot be drawn, with an AI repair. */
"use client";

import { Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";

interface RenderErrorProps {
  summary: string;
  detail: string;
  line?: { number: number; text: string };
  /** Left out where nothing can repair the code. */
  onFix?: () => void;
  busy: boolean;
}

export function RenderError({ summary, detail, line, onFix, busy }: RenderErrorProps) {
  return (
    <div role="alert" className="space-y-2 rounded-lg border border-destructive/30 bg-destructive/5 p-4">
      <p className="text-sm font-medium text-destructive">This diagram could not be drawn</p>
      <p className="text-sm">{summary}</p>
      {line && (
        <p className="overflow-x-auto whitespace-pre rounded bg-muted px-2 py-1 font-mono text-xs">
          {line.number}: {line.text}
        </p>
      )}
      <details className="text-xs text-muted-foreground">
        <summary className="flex min-h-11 cursor-pointer items-center lg:min-h-6">Technical details</summary>
        <p className="whitespace-pre-wrap break-words font-mono">{detail}</p>
      </details>
      {onFix && (
        <Button size="sm" className="h-11 gap-1.5 lg:h-8" onClick={onFix} disabled={busy}>
          <Wrench className="h-3.5 w-3.5" aria-hidden />
          Fix with AI
        </Button>
      )}
    </div>
  );
}
