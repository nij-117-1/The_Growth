"use client";

// src/features/tools/live-transcription/components/LiveTranscriptionApp.tsx
/** Live Transcription workspace: session list, live transcript with the recorder, and notes. */
import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { AlertTriangle, Languages, Loader2, Mic, Plus, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { createSessionAction, deleteSessionAction, renameSessionAction } from "../actions/sessions";
import { useLiveRecorder } from "../hooks/use-live-recorder";
import type { TranscriptSegment, TranscriptSession } from "../types";
import { SessionList } from "./SessionList";
import { TranscriptPanel } from "./TranscriptPanel";
import { NotesPanel } from "./NotesPanel";

interface Props {
  initialSessions: TranscriptSession[];
  transcriptionReady: boolean;
  setupHint: string | null;
}

function nextIndexOf(session: TranscriptSession | undefined): number {
  if (!session || session.segments.length === 0) return 0;
  return Math.max(...session.segments.map((s) => s.index)) + 1;
}

export function LiveTranscriptionApp({ initialSessions, transcriptionReady, setupHint }: Props) {
  const [sessions, setSessions] = useState<TranscriptSession[]>(initialSessions);
  const [selectedId, setSelectedId] = useState<string | null>(initialSessions[0]?.id ?? null);
  const [recordingId, setRecordingId] = useState<string | null>(null);
  const [recorderError, setRecorderError] = useState<string | null>(null);
  const [busy, startTransition] = useTransition();

  const selected = useMemo(() => sessions.find((s) => s.id === selectedId) ?? null, [sessions, selectedId]);

  const recorder = useLiveRecorder({
    onSegment: (sessionId, segment: TranscriptSegment) => {
      setSessions((prev) =>
        prev.map((s) => {
          if (s.id !== sessionId || s.segments.some((x) => x.index === segment.index)) return s;
          const segments = [...s.segments, segment].sort((a, b) => a.index - b.index);
          return { ...s, segments };
        }),
      );
    },
    onError: (message) => {
      setRecorderError(message);
      toast.error(message);
    },
  });

  const recording = recorder.status !== "idle";

  function upsert(updated: TranscriptSession) {
    setSessions((prev) => {
      const others = prev.filter((s) => s.id !== updated.id);
      return [updated, ...others].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    });
  }

  function patchSession(id: string, change: (s: TranscriptSession) => TranscriptSession) {
    setSessions((prev) => prev.map((s) => (s.id === id ? change(s) : s)));
  }

  /** Creates a session without leaving the current one, and selects it. Returns the new session. */
  async function newSession(): Promise<TranscriptSession | null> {
    const result = await createSessionAction();
    if (!result.ok) {
      toast.error(result.error);
      return null;
    }
    upsert(result.data);
    setSelectedId(result.data.id);
    return result.data;
  }

  async function startRecording() {
    if (!transcriptionReady) {
      toast.error("Set up transcription in AI Settings first.");
      return;
    }
    const session = selected ?? (await newSession());
    if (!session) return;
    setRecordingId(session.id);
    setRecorderError(null);
    const started = await recorder.start(session.id, nextIndexOf(session));
    if (!started) setRecordingId(null);
  }

  async function stopRecording() {
    await recorder.stop();
    setRecordingId(null);
    toast.success("Recording stopped. Segments are saved as they are transcribed.");
  }

  function selectSession(id: string) {
    if (recording) return;
    setSelectedId(id);
  }

  function removeSession(id: string) {
    if (recording && id === recordingId) return;
    const name = sessions.find((s) => s.id === id)?.title ?? "this session";
    if (!window.confirm(`Delete "${name}" and its transcript and notes? This cannot be undone.`)) return;
    startTransition(async () => {
      const result = await deleteSessionAction(id);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setSessions((prev) => prev.filter((s) => s.id !== id));
      if (selectedId === id) setSelectedId(sessions.find((s) => s.id !== id)?.id ?? null);
      toast.success("Session deleted.");
    });
  }

  function renameSession(id: string, title: string) {
    startTransition(async () => {
      const result = await renameSessionAction(id, title);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      upsert(result.data);
    });
  }

  const language = useMemo(() => {
    if (!selected) return null;
    const detected = [...selected.segments].reverse().find((s) => s.language);
    return detected?.language ?? null;
  }, [selected]);

  return (
    <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
      <main className="min-w-0 space-y-6">
        {!transcriptionReady && (
          <div role="status" className="flex items-start gap-3 rounded-lg border border-border bg-muted p-4 text-sm">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
            <div className="space-y-1">
              <p>{setupHint ?? "Transcription is not set up yet."}</p>
              <Link href="/settings/ai" className="inline-flex min-h-11 items-center font-medium underline underline-offset-4 sm:min-h-0">
                Open AI Settings
              </Link>
            </div>
          </div>
        )}

        {selected ? (
          <>
            <SessionHeader
              key={selected.id}
              session={selected}
              disabled={recording || busy}
              language={language}
              onRename={(title) => renameSession(selected.id, title)}
            />
            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0">
                <CardTitle className="text-base">
                  <h2>Live transcript</h2>
                </CardTitle>
                <RecordButton
                  status={recorder.status}
                  disabled={!transcriptionReady || (recording && recordingId !== selected.id)}
                  onStart={() => void startRecording()}
                  onStop={() => void stopRecording()}
                />
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-xs text-muted-foreground">
                  While recording, short audio clips are sent to your transcription service. Tell everyone who is
                  speaking before you record them.
                </p>
                {recorderError && (
                  <p role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
                    {recorderError}
                  </p>
                )}
                <TranscriptPanel
                  segments={selected.segments}
                  live={recorder.status === "listening" && recordingId === selected.id}
                  queued={recorder.queued}
                />
              </CardContent>
            </Card>
            <NotesPanel
              key={`notes-${selected.id}`}
              session={selected}
              disabled={recording}
              onGenerated={(notes) => patchSession(selected.id, (s) => ({ ...s, notes }))}
            />
          </>
        ) : (
          <Card>
            <CardContent className="flex flex-col items-center gap-4 py-16 text-center">
              <Mic className="size-10 text-muted-foreground" aria-hidden />
              <div className="space-y-1">
                <p className="font-medium">No session yet</p>
                <p className="text-sm text-muted-foreground">Start a session, then press record. Speech is transcribed as you talk.</p>
              </div>
              <Button className="h-11 sm:h-8" onClick={() => void newSession()} disabled={busy}>
                <Plus className="size-4" aria-hidden /> New session
              </Button>
            </CardContent>
          </Card>
        )}
      </main>

      <aside className="space-y-3 lg:order-first">
        <Button variant="outline" className="h-11 w-full sm:h-8" onClick={() => void newSession()} disabled={recording || busy}>
          <Plus className="size-4" aria-hidden /> New session
        </Button>
        <SessionList
          sessions={sessions}
          selectedId={selectedId}
          recordingId={recordingId}
          locked={recording}
          onSelect={selectSession}
          onDelete={removeSession}
        />
      </aside>
    </div>
  );
}

function RecordButton({
  status,
  disabled,
  onStart,
  onStop,
}: {
  status: "idle" | "starting" | "listening" | "stopping";
  disabled: boolean;
  onStart: () => void;
  onStop: () => void;
}) {
  if (status === "listening") {
    return (
      <Button variant="destructive" className="h-11 sm:h-8" onClick={onStop}>
        <Square className="size-4" aria-hidden /> Stop
      </Button>
    );
  }
  if (status === "starting" || status === "stopping") {
    return (
      <Button disabled className="h-11 sm:h-8">
        <Loader2 className="size-4 animate-spin" aria-hidden />
        {status === "starting" ? "Starting microphone" : "Saving last words"}
      </Button>
    );
  }
  return (
    <Button onClick={onStart} disabled={disabled} className="h-11 sm:h-8">
      <Mic className="size-4" aria-hidden /> Record
    </Button>
  );
}

function SessionHeader({
  session,
  disabled,
  language,
  onRename,
}: {
  session: TranscriptSession;
  disabled: boolean;
  language: string | null;
  onRename: (title: string) => void;
}) {
  const [title, setTitle] = useState(session.title);
  const dirty = title.trim() !== session.title && title.trim().length > 0;

  return (
    <div className="flex flex-wrap items-center gap-3">
      <input
        aria-label="Session name"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onBlur={() => dirty && onRename(title.trim())}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
          if (e.key === "Escape") setTitle(session.title);
        }}
        disabled={disabled}
        maxLength={120}
        className={cn(
          "min-h-11 min-w-0 flex-1 bg-transparent text-2xl font-bold tracking-tight outline-none sm:min-h-0",
          "focus-visible:ring-2 focus-visible:ring-ring rounded-md px-1",
        )}
      />
      {language && (
        <Badge variant="secondary" className="gap-1">
          <Languages className="size-3" aria-hidden /> {language}
        </Badge>
      )}
    </div>
  );
}
