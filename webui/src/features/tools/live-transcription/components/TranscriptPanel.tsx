"use client";

// src/features/tools/live-transcription/components/TranscriptPanel.tsx
/** The transcript as it arrives. Each segment is one spoken phrase, shown in order with its time. */
import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { Copy, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { TranscriptSegment } from "../types";

interface Props {
  segments: TranscriptSegment[];
  live: boolean;
  queued: number;
}

function clock(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

export function TranscriptPanel({ segments, live, queued }: Props) {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (live) endRef.current?.scrollIntoView({ block: "nearest" });
  }, [segments.length, live]);

  async function copyAll() {
    const text = segments.map((s) => s.text).join("\n");
    await navigator.clipboard.writeText(text);
    toast.success("Transcript copied.");
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2 text-sm text-muted-foreground">
        <span className="flex items-center gap-2">
          {live && <span className="size-2 animate-pulse rounded-full bg-red-500" aria-hidden />}
          {live ? "Listening. Pauses end a segment." : segments.length ? "Not recording." : ""}
          {queued > 0 && (
            <span className="flex items-center gap-1">
              <Loader2 className="size-3 animate-spin" aria-hidden /> Transcribing {queued}
            </span>
          )}
        </span>
        {segments.length > 0 && (
          <Button variant="ghost" size="sm" onClick={() => void copyAll()}>
            <Copy className="size-4" aria-hidden /> Copy
          </Button>
        )}
      </div>

      {segments.length === 0 ? (
        <p className="py-10 text-center text-sm text-muted-foreground">
          Press record and start talking. Your words will appear here.
        </p>
      ) : (
        <ol className="max-h-[480px] space-y-3 overflow-y-auto pr-2">
          {segments.map((segment) => (
            <li key={segment.index} className="grid grid-cols-[auto_1fr] gap-3 text-sm leading-relaxed">
              <time className="pt-0.5 text-xs tabular-nums text-muted-foreground" dateTime={segment.createdAt}>
                {clock(segment.createdAt)}
              </time>
              <p className="whitespace-pre-wrap">{segment.text}</p>
            </li>
          ))}
        </ol>
      )}
      <div ref={endRef} />
    </div>
  );
}
