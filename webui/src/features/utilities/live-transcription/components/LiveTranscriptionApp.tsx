"use client";

// src/features/utilities/live-transcription/components/LiveTranscriptionApp.tsx
/** Live Transcription workspace: session list, live transcript with the recorder, and notes. */
import { useEffect, useMemo, useState, useSyncExternalStore, useTransition } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { AlertTriangle, ChevronDown, Languages, Loader2, Mic, Plus, Square, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import {
  createSessionAction,
  deleteSessionAction,
  loadSessionsAction,
  renameSessionAction,
} from "../actions/sessions";
import { useLiveRecorder } from "../hooks/use-live-recorder";
import type { TranscriptSegment, TranscriptSession } from "../types";
import { SessionList } from "./SessionList";
import { TranscriptPanel } from "./TranscriptPanel";
import { NotesPanel } from "./NotesPanel";
import { UnsentClips } from "./UnsentClips";
import { dropSession, getServerState, getState, onSaved, subscribe } from "../lib/upload-queue";
import { titleFromFirstWords } from "../lib/title";

interface Props {
  initialSessions: TranscriptSession[];
  transcriptionReady: boolean;
  setupHint: string | null;
}

const OFFLINE = { ok: false as const, error: "Could not reach the app server. Check your connection." };

function addSegment(session: TranscriptSession, segment: TranscriptSegment): TranscriptSession {
  if (session.segments.some((x) => x.index === segment.index)) return session;
  const next = { ...session, segments: [...session.segments, segment].sort((a, b) => a.index - b.index) };
  return { ...next, title: titleFromFirstWords(next) };
}

export function LiveTranscriptionApp({ initialSessions, transcriptionReady, setupHint }: Props) {
  const [sessions, setSessions] = useState<TranscriptSession[]>(initialSessions);
  const [selectedId, setSelectedId] = useState<string | null>(initialSessions[0]?.id ?? null);
  const [recordingId, setRecordingId] = useState<string | null>(null);
  const [recorderError, setRecorderError] = useState<string | null>(null);
  const [busy, startTransition] = useTransition();

  const [syncing, setSyncing] = useState(true);
  const [listOpen, setListOpen] = useState(false);
  const queue = useSyncExternalStore(subscribe, getState, getServerState);

  const selected = useMemo(() => sessions.find((s) => s.id === selectedId) ?? null, [sessions, selectedId]);

  useEffect(
    () =>
      onSaved((sessionId, segment) => {
        setSessions((prev) => prev.map((s) => (s.id === sessionId ? addSegment(s, segment) : s)));
      }),
    [],
  );

  // The page may come from the router cache, so it can miss words saved after it was rendered.
  useEffect(() => {
    let cancelled = false;
    void loadSessionsAction()
      .catch(() => OFFLINE)
      .then((result) => {
        if (cancelled) return;
        if (result.ok) {
          setSessions((prev) =>
            result.data.map((fresh) =>
              (prev.find((s) => s.id === fresh.id)?.segments ?? []).reduce(addSegment, fresh),
            ),
          );
          setSelectedId((id) => (result.data.some((s) => s.id === id) ? id : (result.data[0]?.id ?? null)));
        }
        setSyncing(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const recorder = useLiveRecorder({
    onError: (message) => {
      setRecorderError(message);
      toast.error(message);
    },
  });

  const recording = recorder.status !== "idle";
  const queuedHere = selected ? (queue.queued[selected.id] ?? 0) : 0;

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
    const result = await createSessionAction().catch(() => OFFLINE);
    if (!result.ok) {
      toast.error(result.error);
      return null;
    }
    upsert(result.data);
    setSelectedId(result.data.id);
    setListOpen(false);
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
    const savedMax = session.segments.reduce((max, s) => Math.max(max, s.index), -1);
    const started = await recorder.start(session.id, savedMax);
    if (!started) setRecordingId(null);
  }

  async function stopRecording() {
    await recorder.stop();
    setRecordingId(null);
    if (getState().unsent.length > 0) toast.warning("Recording stopped. Some audio is not saved yet.");
    else toast.success("Recording stopped and saved.");
  }

  function selectSession(id: string) {
    if (recording) return;
    setSelectedId(id);
    setRecorderError(null);
    setListOpen(false);
  }

  function removeSession(id: string) {
    if (recording && id === recordingId) return;
    const name = sessions.find((s) => s.id === id)?.title ?? "this session";
    const unsent = queue.unsent.some((c) => c.sessionId === id) ? " Its unsaved audio is discarded too." : "";
    if (!window.confirm(`Delete "${name}" and its transcript and notes?${unsent} This cannot be undone.`)) return;
    startTransition(async () => {
      const result = await deleteSessionAction(id).catch(() => OFFLINE);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      dropSession(id);
      setSessions((prev) => prev.filter((s) => s.id !== id));
      if (selectedId === id) setSelectedId(sessions.find((s) => s.id !== id)?.id ?? null);
      toast.success("Session deleted.");
    });
  }

  function renameSession(id: string, title: string) {
    startTransition(async () => {
      const result = await renameSessionAction(id, title).catch(() => OFFLINE);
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
      <aside className="min-w-0 space-y-3 max-lg:flex max-lg:flex-wrap max-lg:gap-2 max-lg:space-y-0">
        <Button variant="outline" className="h-11 w-full max-lg:w-auto max-lg:flex-1 sm:h-11 lg:h-8" onClick={() => void newSession()} disabled={recording || busy || syncing}>
          <Plus className="size-4" aria-hidden /> New session
        </Button>
        {sessions.length > 0 && (
          <Button
            variant="ghost"
            className="h-11 w-full justify-between max-lg:w-auto max-lg:flex-1 sm:h-11 lg:hidden"
            aria-expanded={listOpen}
            aria-controls="transcription-sessions"
            onClick={() => setListOpen((open) => !open)}
          >
            Saved sessions ({sessions.length})
            <ChevronDown className={cn("size-4", listOpen && "rotate-180")} aria-hidden />
          </Button>
        )}
        <div id="transcription-sessions" className={cn("max-h-[60vh] overflow-y-auto max-lg:basis-full lg:block", !listOpen && "hidden")}>
          <SessionList
            sessions={sessions}
            selectedId={selectedId}
            recordingId={recordingId}
            locked={recording}
            onSelect={selectSession}
            onDelete={removeSession}
          />
        </div>
      </aside>

      <div className="min-w-0 space-y-6">
        {!transcriptionReady && (
          <div role="status" className="flex items-start gap-3 rounded-lg border border-border bg-muted p-4 text-sm">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
            <div className="space-y-1">
              <p>{setupHint ?? "Transcription is not set up yet."}</p>
              <Link href="/settings/ai" className="inline-flex min-h-11 items-center font-medium underline underline-offset-4 lg:min-h-0">
                Open AI Settings
              </Link>
            </div>
          </div>
        )}

        <UnsentClips clips={queue.unsent} />

        {recorderError && (
          <div role="alert" className="flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
            <p className="min-w-0 flex-1">{recorderError}</p>
            <Button
              variant="ghost"
              size="icon"
              className="-m-2 size-11 shrink-0 lg:m-0 lg:size-6"
              aria-label="Dismiss message"
              onClick={() => setRecorderError(null)}
            >
              <X className="size-4" aria-hidden />
            </Button>
          </div>
        )}

        {selected ? (
          <>
            <SessionHeader
              key={`${selected.id}:${selected.title}`}
              session={selected}
              disabled={recording || busy}
              language={language}
              onRename={(title) => renameSession(selected.id, title)}
            />
            <Card>
              <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-4 space-y-0">
                <CardTitle className="text-base">
                  <h2>Live transcript</h2>
                </CardTitle>
                <RecordButton
                  status={recorder.status}
                  disabled={!transcriptionReady || syncing || (recording && recordingId !== selected.id)}
                  onStart={() => void startRecording()}
                  onStop={() => void stopRecording()}
                />
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-xs text-muted-foreground">
                  While recording, short audio clips are sent to your transcription service. Tell everyone who is
                  speaking before you record them. Leaving this page stops the recording.
                </p>
                {recorder.status === "starting" && (
                  <p role="status" className="text-sm">If the browser asks, allow microphone access.</p>
                )}
                {recorder.quiet && (
                  <p role="status" className="rounded-md border border-border bg-muted p-3 text-sm">
                    No speech heard yet. Check that the right microphone is selected and not muted, or move closer.
                  </p>
                )}
                <TranscriptPanel
                  session={selected}
                  live={recorder.status === "listening" && recordingId === selected.id}
                  queued={queuedHere}
                />
              </CardContent>
            </Card>
            <NotesPanel
              key={`notes-${selected.id}`}
              session={selected}
              disabled={recording || queuedHere > 0}
              onGenerated={(notes) => patchSession(selected.id, (s) => ({ ...s, notes }))}
            />
          </>
        ) : (
          <Card>
            <CardContent className="flex flex-col items-center gap-4 py-16 text-center">
              <Mic className="size-10 text-muted-foreground" aria-hidden />
              <div className="space-y-1">
                <p className="font-medium">No session yet</p>
                <p className="max-w-md text-sm text-muted-foreground">
                  For example: start a session before a 30 minute lecture, press Record, and afterwards press Generate
                  notes to get the summary and key points.
                </p>
              </div>
              <Button className="h-11 sm:h-11 lg:h-8" onClick={() => void newSession()} disabled={busy || syncing}>
                <Plus className="size-4" aria-hidden /> New session
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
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
      <Button variant="destructive" className="h-11 sm:h-11 lg:h-8" onClick={onStop}>
        <Square className="size-4" aria-hidden /> Stop
      </Button>
    );
  }
  if (status === "starting" || status === "stopping") {
    return (
      <Button disabled className="h-11 sm:h-11 lg:h-8">
        <Loader2 className="size-4 animate-spin" aria-hidden />
        {status === "starting" ? "Starting microphone" : "Saving last words"}
      </Button>
    );
  }
  return (
    <Button onClick={onStart} disabled={disabled} className="h-11 sm:h-11 lg:h-8">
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
        onBlur={() => (dirty ? onRename(title.trim()) : setTitle(session.title))}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
          if (e.key === "Escape") setTitle(session.title);
        }}
        disabled={disabled}
        maxLength={120}
        className={cn(
          "min-h-11 min-w-0 flex-1 bg-transparent text-2xl font-bold max-sm:basis-full max-sm:text-lg tracking-tight outline-none lg:min-h-0",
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
