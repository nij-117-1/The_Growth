// src/features/learning/tutor-chat/components/chat/ExportTranscriptButtons.tsx
/**
 * Copy or download the transcript as Markdown. The Markdown is built on the
 * client from the session already in view, so nothing extra is sent to the
 * server. Replies are labelled AI-generated in the export.
 */
"use client";

import { useState } from "react";
import { Check, Copy, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { TutorChatSession } from "../../types";
import { transcriptFileName, transcriptToMarkdown } from "../../lib/transcript-markdown";

interface ExportTranscriptButtonsProps {
  session: TutorChatSession;
  disabled?: boolean;
}

export function ExportTranscriptButtons({ session, disabled }: ExportTranscriptButtonsProps) {
  const [status, setStatus] = useState<{ text: string; ok: boolean } | null>(null);
  const hasMessages = session.chat_history.length > 0;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(transcriptToMarkdown(session));
      setStatus({ text: "Transcript copied as Markdown.", ok: true });
    } catch {
      setStatus({ text: "Copy failed. Your browser may block clipboard access.", ok: false });
    }
  };

  const handleDownload = () => {
    const blob = new Blob([transcriptToMarkdown(session)], {
      type: "text/markdown;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = transcriptFileName(session);
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setStatus({ text: "Transcript downloaded.", ok: true });
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        variant="outline"
        size="sm"
        className="h-11 sm:h-11 gap-1.5 md:h-7"
        onClick={handleCopy}
        disabled={disabled || !hasMessages}
      >
        <Copy className="h-3.5 w-3.5" />
        Copy Markdown
      </Button>
      <Button
        variant="outline"
        size="sm"
        className="h-11 sm:h-11 gap-1.5 md:h-7"
        onClick={handleDownload}
        disabled={disabled || !hasMessages}
      >
        <Download className="h-3.5 w-3.5" />
        Download .md
      </Button>
      <span role="status" className="text-xs text-muted-foreground">
        {status && (
          <span className={status.ok ? "inline-flex items-center gap-1" : "text-destructive"}>
            {status.ok && <Check className="h-3 w-3" aria-hidden="true" />}
            {status.text}
          </span>
        )}
      </span>
    </div>
  );
}
