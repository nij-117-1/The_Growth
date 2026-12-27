"use client";

// src/features/utilities/live-transcription/components/UnsentClips.tsx
/** Audio that could not be transcribed yet. It stays here until it is saved or the user discards it. */
import { Download, RotateCcw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { downloadFile } from "../lib/export";
import { discardUnsent, retryUnsent, type UnsentClip } from "../lib/upload-queue";

export function UnsentClips({ clips }: { clips: readonly UnsentClip[] }) {
  if (clips.length === 0) return null;
  const count = `${clips.length} audio ${clips.length === 1 ? "clip" : "clips"}`;

  function discard() {
    if (window.confirm(`Discard ${count} that were not transcribed? This cannot be undone.`)) discardUnsent();
  }

  return (
    <div role="alert" className="space-y-3 rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm">
      <div className="space-y-1">
        <p className="font-medium">{count} not saved yet</p>
        <p>
          {clips[clips.length - 1].error} The audio is held in this tab only, so retry or download it before you close
          or reload the page.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button className="h-11 sm:h-11 lg:h-8" onClick={retryUnsent}>
          <RotateCcw className="size-4" aria-hidden /> Retry
        </Button>
        <Button
          variant="outline"
          className="h-11 sm:h-11 lg:h-8"
          onClick={() => clips.forEach((c) => downloadFile(`clip-${c.index + 1}.wav`, c.wav))}
        >
          <Download className="size-4" aria-hidden /> Download audio
        </Button>
        <Button variant="ghost" className="h-11 sm:h-11 lg:h-8" onClick={discard}>
          <Trash2 className="size-4" aria-hidden /> Discard
        </Button>
      </div>
    </div>
  );
}
