// src/features/learning/explainer/components/ResultActions.tsx
/**
 * Next-step toolbar for a finished result: copy, download as Markdown and an
 * optional regenerate. A result with no next action is a dead end, so every
 * generator result panel should render this above or below its output.
 */
"use client";

import { useEffect, useState } from "react";
import { Check, Copy, Download, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ResultActionsProps {
  /** Returns the full result as Markdown/plain text. */
  getText: () => string;
  /** Download file name without extension. */
  filename: string;
  onRegenerate?: () => void;
  /** Disables all three buttons. Kept for existing callers. */
  disabled?: boolean;
  /** Per-button overrides. Each falls back to `disabled` when not set. */
  copyDisabled?: boolean;
  downloadDisabled?: boolean;
  regenerateDisabled?: boolean;
}

export function ResultActions({
  getText,
  filename,
  onRegenerate,
  disabled,
  copyDisabled,
  downloadDisabled,
  regenerateDisabled,
}: ResultActionsProps) {
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(getText());
      setCopyFailed(false);
      setCopied(true);
    } catch {
      setCopyFailed(true); // Clipboard blocked (non-secure context): point at Download instead.
    }
  }

  function download() {
    const blob = new Blob([getText()], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${filename.replace(/[^\w.-]+/g, "-").slice(0, 60) || "result"}.md`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="flex flex-wrap items-center gap-2" role="toolbar" aria-label="Result actions">
      <Button type="button" variant="outline" className="h-11 gap-1.5 max-sm:size-11 max-sm:px-0 sm:h-11 md:h-8" onClick={copy} disabled={copyDisabled ?? disabled}>
        {copied ? <Check className="h-4 w-4 text-success" /> : <Copy className="h-4 w-4" />}
        <span className="max-sm:sr-only">{copied ? "Copied" : "Copy"}</span>
      </Button>
      <Button type="button" variant="outline" className="h-11 gap-1.5 max-sm:size-11 max-sm:px-0 sm:h-11 md:h-8" onClick={download} disabled={downloadDisabled ?? disabled}>
        <Download className="h-4 w-4" />
        <span className="max-sm:sr-only">Download</span>
      </Button>
      {onRegenerate && (
        <Button type="button" variant="ghost" className="h-11 gap-1.5 max-sm:size-11 max-sm:px-0 sm:h-11 md:h-8" onClick={onRegenerate} disabled={regenerateDisabled ?? disabled}>
          <RefreshCw className="h-4 w-4" />
          <span className="max-sm:sr-only">Regenerate</span>
        </Button>
      )}
      <span className="sr-only" role="status" aria-live="polite">
        {copied ? "Copied to clipboard" : ""}
      </span>
      {copyFailed && (
        <p role="alert" className="w-full text-xs text-destructive">
          Could not copy. Use Download instead.
        </p>
      )}
    </div>
  );
}
