"use client";
/** Record yourself and listen back. Recordings stay in this browser and are never uploaded. */
import { useEffect, useRef, useState } from "react";
import { Mic, Play, Square, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { preferredRecordingType } from "@/features/voice/lib/audio";
import { midiToFrequency, noteName } from "../lib/music";
import { MAX_TAKES, deleteTake, listTakes, saveTake, type Take } from "../lib/takes";
import { tone, useAudio } from "./audio";
import { useResults, type History } from "./results";

const MAX_SECONDS = 180;
const REFERENCE = [48, 52, 55, 60, 64, 67];

interface Row extends Take {
  url: string;
}

const withUrl = (take: Take): Row => ({ ...take, url: URL.createObjectURL(take.blob) });
const when = (at: string) => new Date(at).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

export function Recorder({ owner, history }: { owner: string; history: History }) {
  const audio = useAudio();
  const results = useResults(history);
  const [takes, setTakes] = useState<Row[] | null>(null);
  const [state, setState] = useState<"idle" | "starting" | "recording">("idle");
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState("");
  const recorder = useRef<MediaRecorder | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const alive = useRef(true);
  const urls = useRef<string[]>([]);

  const add = (take: Take) => {
    const row = withUrl(take);
    urls.current.push(row.url);
    return row;
  };

  useEffect(() => {
    alive.current = true;
    const made = urls.current;
    listTakes(owner)
      .then((list) => {
        if (!alive.current) return;
        const rows = list.map(withUrl);
        made.push(...rows.map((row) => row.url));
        setTakes(rows);
      })
      .catch(() => {
        setTakes([]);
        setError("Saved recordings could not be opened in this browser. New ones last until you leave the page.");
      });
    return () => {
      alive.current = false;
      window.clearTimeout(timer.current);
      const active = recorder.current;
      if (active) {
        active.onstop = null;
        active.stream.getTracks().forEach((track) => track.stop());
      }
      made.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [owner]);

  const stop = () => {
    if (recorder.current?.state === "recording") recorder.current.stop();
  };

  const start = async () => {
    setError("");
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError("This browser cannot record here. Recording needs a secure (https) address.");
      return;
    }
    setState("starting");
    let stream: MediaStream;
    try {
      // The filters for calls distort singing and instruments, so they are off.
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    } catch (failure) {
      setState("idle");
      setError(
        failure instanceof DOMException && failure.name === "NotAllowedError"
          ? "Microphone access was blocked. Allow it in the browser and try again."
          : "Could not start the microphone. Check that one is connected.",
      );
      return;
    }
    if (!alive.current) return stream.getTracks().forEach((track) => track.stop());
    const chunks: Blob[] = [];
    const type = preferredRecordingType();
    const active = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
    active.ondataavailable = (event) => chunks.push(event.data);
    active.onstop = async () => {
      window.clearTimeout(timer.current);
      stream.getTracks().forEach((track) => track.stop());
      recorder.current = null;
      setState("idle");
      const take: Take = { id: crypto.randomUUID(), owner, at: new Date().toISOString(), blob: new Blob(chunks, { type: active.mimeType }) };
      const row = add(take);
      setTakes((old) => [...(old ?? []), row]);
      results.save({ activity: "record", correct: 0, total: 0 });
      try {
        await saveTake(take);
      } catch {
        setError("This recording could not be kept. It will be gone when you leave the page.");
      }
    };
    recorder.current = active;
    active.start();
    timer.current = window.setTimeout(stop, MAX_SECONDS * 1000);
    setState("recording");
  };

  const remove = async (id: string) => {
    setConfirming("");
    try {
      await deleteTake(id);
      setTakes((old) => old?.filter((take) => take.id !== id) ?? null);
    } catch {
      setError("That recording could not be deleted.");
    }
  };

  const reference = (note: number) => {
    const context = audio();
    if (!context) return setError("This browser cannot play sound.");
    tone(context, midiToFrequency(note), context.currentTime + 0.05, 2);
  };

  const full = (takes?.length ?? 0) >= MAX_TAKES;
  // The first take stays at the bottom to compare with.
  const newest = takes ? [...takes].reverse() : [];

  return (
    <div className="space-y-4">
      <section aria-label="Reference notes" className="space-y-2 rounded-xl border bg-card p-4">
        <p className="font-medium">Need a starting note?</p>
        <div className="flex flex-wrap gap-2">
          {REFERENCE.map((note) => (
            <Button key={note} variant="outline" className="h-11 sm:h-11" disabled={state === "recording"} onClick={() => reference(note)}>
              <Play aria-hidden="true" /> {noteName(note)}
            </Button>
          ))}
        </div>
      </section>
      <section aria-label="Record" className="space-y-2 rounded-xl border bg-card p-4">
        <Button className="h-11 sm:h-11" disabled={takes === null || state === "starting" || (full && state === "idle")} onClick={state === "recording" ? stop : start}>
          {state === "recording" ? <Square aria-hidden="true" /> : <Mic aria-hidden="true" />}
          {state === "recording" ? "Stop" : state === "starting" ? "Waiting for the microphone…" : "Record"}
        </Button>
        <p role="status" className="text-sm text-muted-foreground">
          {state === "recording"
            ? "Recording. It stops by itself after 3 minutes."
            : full
              ? `You have ${MAX_TAKES} recordings. Delete one to record again.`
              : "Recordings stay in this browser. Clearing browser data removes them."}
        </p>
      </section>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {results.failed && <p role="alert" className="text-sm text-destructive">Today’s practice was not counted.</p>}
      <section aria-labelledby="takes" className="space-y-2">
        <h2 id="takes" className="text-lg font-semibold">Your recordings</h2>
        {takes === null ? (
          <p role="status" className="text-sm text-muted-foreground">Loading recordings…</p>
        ) : newest.length === 0 ? (
          <p className="text-sm text-muted-foreground">None yet. Try one line of a song. Your first take is worth keeping to compare later.</p>
        ) : (
          <ul className="space-y-2">
            {newest.map((take, i) => (
              <li key={take.id} className="space-y-2 rounded-xl border bg-card p-3">
                <p className="text-sm font-medium">
                  {when(take.at)}
                  {i === newest.length - 1 && newest.length > 1 ? " · your first" : ""}
                </p>
                <audio controls src={take.url} className="w-full" aria-label={`Recording from ${when(take.at)}`} />
                <Button variant="ghost" className="h-11 sm:h-11" onClick={() => (confirming === take.id ? remove(take.id) : setConfirming(take.id))} onBlur={() => setConfirming("")}>
                  <Trash2 aria-hidden="true" /> {confirming === take.id ? `Delete the ${when(take.at)} recording?` : "Delete"}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
