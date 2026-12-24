/** Collapsed editor that lets the user change the diagram code and redraw it. */
"use client";

import { useState } from "react";
import { Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

export function CodeEditor({ code, onApply }: { code: string; onApply: (code: string) => void }) {
  const [draft, setDraft] = useState(code);
  const [source, setSource] = useState(code);
  if (code !== source) {
    setSource(code);
    setDraft(code);
  }

  return (
    <details className="rounded-lg border border-border">
      <summary className="flex min-h-11 cursor-pointer items-center rounded-lg px-3 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring">
        Edit the code yourself
      </summary>
      <div className="space-y-2 border-t border-border p-3">
        <Textarea
          aria-label="Diagram code"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          spellCheck={false}
          className="max-h-80 min-h-40 resize-y font-mono text-base sm:text-xs"
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-11 gap-1.5 sm:h-8"
          onClick={() => onApply(draft)}
          disabled={!draft.trim() || draft === code}
        >
          <Play className="h-3.5 w-3.5" aria-hidden />
          Redraw
        </Button>
      </div>
    </details>
  );
}
