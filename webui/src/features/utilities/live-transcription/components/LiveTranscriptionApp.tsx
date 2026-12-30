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
import { recordBlockedReason } from "../lib/record-hint";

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

// Adopted design (design-lab, 2026-12-30). Differs on purpose: Record starts a session by itself when none is open
// (one tap to the first recording), the empty state shows a labelled example instead of a bare icon, a disabled
// Record says why next to the button, and the saved-session list stays a side column on desktop and a toggle on phones.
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
  const recordBlock = recordBlockedReason({
    transcriptionReady,
    syncing,
    recordingElsewhere: recording && recordingId !== (selected?.id ?? null),
  });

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
    else toast.success("Recording stopped and saved. Generate notes when you are ready.");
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
          <div id="transcription-setup" role="status" className="flex items-start gap-3 rounded-lg border border-border bg-muted p-4 text-sm">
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
                  disabled={recordBlock !== null}
                  describedBy={recordBlock ? "record-hint" : undefined}
                  onStart={() => void startRecording()}
                  onStop={() => void stopRecording()}
                />
              </CardHeader>
              <CardContent className="space-y-4">
                {recordBlock && (
                  <p id="record-hint" className="text-sm text-muted-foreground">
                    {recordBlock}
                  </p>
                )}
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
            <CardContent className="grid gap-8 p-6 sm:p-8 lg:grid-cols-2 lg:items-center">
              <div className="flex flex-col items-start gap-4">
                <span className="flex size-11 items-center justify-center rounded-full bg-muted">
                  <Mic className="size-5 text-muted-foreground" aria-hidden />
                </span>
                <div className="space-y-1">
                  <h2 className="text-base font-semibold">Start your first recording</h2>
                  <p className="text-sm text-muted-foreground">
                    Press Record. A session is made for you, and your words appear after each pause. Stop when you are
                    done, then generate notes.
                  </p>
                </div>
                {/* aria-disabled, not disabled: keyboard users can still reach Record and hear the reason. */}
                <Button
                  className="h-11 sm:h-11 lg:h-9 aria-disabled:pointer-events-none aria-disabled:opacity-50 focus-visible:ring-ring"
                  onClick={recordBlock ? undefined : () => void startRecording()}
                  aria-disabled={recordBlock !== null || undefined}
                  aria-describedby={recordBlock ? "record-hint" : undefined}
                >
                  <Mic className="size-4" aria-hidden /> Record
                </Button>
                {recordBlock ? (
                  <p id="record-hint" className="text-sm text-muted-foreground">
                    {recordBlock}
                  </p>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Want to name it first?{" "}
                    <button
                      type="button"
                      className="min-h-11 font-medium underline underline-offset-4 focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:min-h-0"
                      onClick={() => void newSession()}
                      disabled={busy || syncing}
                    >
                      Create a session
                    </button>
                  </p>
                )}
              </div>
              <ExampleSession />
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
  describedBy,
  onStart,
  onStop,
}: {
  status: "idle" | "starting" | "listening" | "stopping";
  disabled: boolean;
  describedBy?: string;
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
    // aria-disabled keeps the button focusable, so the linked reason is reachable by keyboard and screen reader.
    <Button
      onClick={disabled ? undefined : onStart}
      aria-disabled={disabled || undefined}
      aria-describedby={describedBy}
      className="h-11 sm:h-11 lg:h-8 aria-disabled:pointer-events-none aria-disabled:opacity-50 focus-visible:ring-ring"
    >
      <Mic className="size-4" aria-hidden /> Record
    </Button>
  );
}

/** A labelled sample of what a session looks like. It is fixed text, not the person's data. */
function ExampleSession() {
  return (
    <div className="space-y-3 rounded-lg border border-dashed border-border bg-muted/40 p-4 text-sm">
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Example, not your data</p>
      <ol className="space-y-2 leading-relaxed">
        <li className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
          <span className="text-xs tabular-nums text-muted-foreground">00:00</span>
          <span>“Today we are covering three things.”</span>
        </li>
        <li className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
          <span className="text-xs tabular-nums text-muted-foreground">00:21</span>
          <span>“First, the budget for the summer trip.”</span>
        </li>
      </ol>
      <div className="space-y-1 border-t border-border pt-3">
        <p className="flex items-center gap-2 font-medium">
          Notes <span className="text-xs font-normal text-muted-foreground">AI-generated</span>
        </p>
        <p className="text-muted-foreground">Key points: summer budget, travel dates, who books the hotel.</p>
      </div>
    </div>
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
