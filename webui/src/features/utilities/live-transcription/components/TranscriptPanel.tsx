"use client";

// src/features/utilities/live-transcription/components/TranscriptPanel.tsx
/** The transcript as it arrives. Each segment is one spoken phrase, shown in order with its time. */
import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { Copy, Download, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { TranscriptSession } from "../types";
import { downloadFile, sessionToMarkdown } from "../lib/export";
import { useIsClient } from "../lib/use-is-client";

interface Props {
  session: TranscriptSession;
  live: boolean;
  queued: number;
}

function clock(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

export function TranscriptPanel({ session, live, queued }: Props) {
  const { segments } = session;
  const endRef = useRef<HTMLDivElement>(null);
  const mounted = useIsClient();

  useEffect(() => {
    if (live) endRef.current?.scrollIntoView({ block: "nearest" });
  }, [segments.length, live]);

  async function copyAll() {
    const text = segments.map((s) => s.text).join("\n");
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Transcript copied.");
    } catch {
      toast.error("Could not copy. Select the text and copy it by hand.");
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
        <span role="status" className="flex flex-wrap items-center gap-2">
          {live && <span className="size-2 animate-pulse rounded-full bg-destructive motion-reduce:animate-none" aria-hidden />}
          {live ? "Listening. Text appears after each pause." : segments.length ? "Not recording." : ""}
          {queued > 0 && (
            <span className="flex items-center gap-1">
              <Loader2 className="size-3 animate-spin" aria-hidden /> Transcribing {queued}
            </span>
          )}
        </span>
        {segments.length > 0 && (
          <span className="flex gap-1">
            <Button variant="ghost" size="sm" className="h-11 sm:h-11 lg:h-7" onClick={() => void copyAll()}>
              <Copy className="size-4" aria-hidden /> Copy
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-11 sm:h-11 lg:h-7"
              onClick={() =>
                downloadFile(`${session.title}.md`, new Blob([sessionToMarkdown(session)], { type: "text/markdown" }))
              }
            >
              <Download className="size-4" aria-hidden /> Download
            </Button>
          </span>
        )}
      </div>

      {segments.length === 0 ? (
        <p className="py-10 text-center text-sm text-muted-foreground">
          Press Record and say something like “Today we are covering three things.” Your words appear here after you
          pause.
        </p>
      ) : (
        <ol
          tabIndex={0}
          aria-label="Transcript"
          className="max-h-[480px] max-lg:max-h-[50dvh] space-y-3 overflow-y-auto rounded-md pr-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {segments.map((segment) => (
            <li key={segment.index} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 max-sm:grid-cols-1 max-sm:gap-0 text-sm leading-relaxed">
              <time className="pt-0.5 text-xs tabular-nums text-muted-foreground" dateTime={segment.createdAt}>
                {mounted ? clock(segment.createdAt) : ""}
              </time>
              <p className="whitespace-pre-wrap break-words">{segment.text}</p>
            </li>
          ))}
        </ol>
      )}
      <div ref={endRef} />
    </div>
  );
}
