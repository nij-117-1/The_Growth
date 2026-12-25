"use client";

/** Record a phrase and play it back beside the model one. Kept in memory only. */
import { useEffect, useState } from "react";
import { Mic, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRecorder } from "@/features/practice/speech-rehearsal/hooks/useRecorder";

export function SayItBack() {
  const [url, setUrl] = useState("");
  const recording = useRecorder(20, (blob) => setUrl(URL.createObjectURL(blob)));
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  const live = recording.state === "recording";

  return (
    <div className="space-y-2">
      <Button type="button" variant="outline" className="h-11" disabled={recording.state === "starting"} onClick={live ? recording.stop : recording.start}>
        {live ? <Square aria-hidden="true" /> : <Mic aria-hidden="true" />} {live ? "Stop" : "Say it back"}
      </Button>
      <p className="text-xs text-muted-foreground">Play a phrase above, say it, then compare by ear. This is a rough check, not an accent score. The recording stays on this device.</p>
      {recording.error && <p role="alert" className="text-sm text-destructive">{recording.error}</p>}
      {url && <audio controls src={url} className="w-full" aria-label="Your recording" />}
    </div>
  );
}
