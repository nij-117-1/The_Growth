"use client";
// Adopted design (design-lab, 2026-12-30). Differs on purpose: Record is the first and only large control, with a live level bar and timer so a silent take is noticed early; the first take and the latest sit side by side to compare; starting notes move to a compact row below instead of above the action.
/** Record yourself and listen back. Recordings stay in this browser and are never uploaded. */
import { useEffect, useRef, useState } from "react";
import { Mic, Play, Square, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { preferredRecordingType } from "@/features/voice/lib/audio";
import { midiToFrequency, noteName } from "../lib/music";
import { formatElapsed, inputLevel, silentSoFar } from "../lib/recorder-meter";
import { MAX_TAKES, deleteTake, listTakes, saveTake, type Take } from "../lib/takes";
import { tone, useAudio } from "./audio";
import { useResults, type History } from "./results";

const MAX_SECONDS = 180;
const REFERENCE = [48, 52, 55, 60, 64, 67];

interface Row extends Take {
  url: string;
}

/** The live level meter's audio context and the frame loop that feeds the bar. */
interface Meter {
  context: AudioContext;
  frame: number;
}

const withUrl = (take: Take): Row => ({ ...take, url: URL.createObjectURL(take.blob) });
const when = (at: string) => new Date(at).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

function closeMeter(meter: Meter | null) {
  if (!meter) return;
  window.cancelAnimationFrame(meter.frame);
  meter.context.close().catch(() => undefined);
}

/** Reads the microphone's level each frame. The meter is a helper: recording still works without it. */
function startMeter(stream: MediaStream, onLevel: (value: number) => void): Meter | null {
  try {
    const context = new AudioContext();
    const analyser = context.createAnalyser();
    analyser.fftSize = 2048;
    context.createMediaStreamSource(stream).connect(analyser);
    const samples = new Float32Array(analyser.fftSize);
    const meter: Meter = { context, frame: 0 };
    const tick = () => {
      analyser.getFloatTimeDomainData(samples);
      onLevel(inputLevel(samples));
      meter.frame = window.requestAnimationFrame(tick);
    };
    meter.frame = window.requestAnimationFrame(tick);
    return meter;
  } catch {
    return null;
  }
}

export function Recorder({ owner, history }: { owner: string; history: History }) {
  const audio = useAudio();
  const results = useResults(history);
  const [takes, setTakes] = useState<Row[] | null>(null);
  const [state, setState] = useState<"idle" | "starting" | "recording">("idle");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [confirming, setConfirming] = useState("");
  const [seconds, setSeconds] = useState(0);
  const [quiet, setQuiet] = useState(false);
  const recorder = useRef<MediaRecorder | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const clock = useRef<number | undefined>(undefined);
  const meter = useRef<Meter | null>(null);
  const bar = useRef<HTMLDivElement>(null);
  const peak = useRef(0);
  const elapsed = useRef(0);
  const alive = useRef(true);
  const urls = useRef<string[]>([]);

  const add = (take: Take) => {
    const row = withUrl(take);
    urls.current.push(row.url);
    return row;
  };

  const setBar = (value: number) => {
    if (bar.current) bar.current.style.transform = `scaleX(${value})`;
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
      window.clearInterval(clock.current);
      closeMeter(meter.current);
      meter.current = null;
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
    setNotice("");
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
      window.clearInterval(clock.current);
      closeMeter(meter.current);
      meter.current = null;
      setBar(0);
      stream.getTracks().forEach((track) => track.stop());
      recorder.current = null;
      setState("idle");
      setQuiet(false);
      const take: Take = { id: crypto.randomUUID(), owner, at: new Date().toISOString(), blob: new Blob(chunks, { type: active.mimeType }) };
      const row = add(take);
      setTakes((old) => [...(old ?? []), row]);
      results.save({ activity: "record", correct: 0, total: 0 });
      try {
        await saveTake(take);
        setNotice("Saved in this browser. Listen back below.");
      } catch {
        setError("This recording could not be kept. It will be gone when you leave the page.");
      }
    };
    recorder.current = active;
    peak.current = 0;
    elapsed.current = 0;
    setSeconds(0);
    setQuiet(false);
    meter.current = startMeter(stream, (value) => {
      peak.current = Math.max(peak.current, value);
      setBar(value);
    });
    active.start();
    timer.current = window.setTimeout(stop, MAX_SECONDS * 1000);
    clock.current = window.setInterval(() => {
      elapsed.current += 1;
      setSeconds(elapsed.current);
      setQuiet(silentSoFar(peak.current, elapsed.current));
    }, 1000);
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
  const recording = state === "recording";
  // The first take stays at the bottom to compare with.
  const newest = takes ? [...takes].reverse() : [];
  const compare = takes && takes.length > 1 ? { first: takes[0], latest: takes[takes.length - 1] } : null;

  return (
    <div className="space-y-4">
      <section aria-label="Record" className="space-y-3 rounded-xl border bg-card p-4">
        <div className="flex flex-wrap items-center gap-3">
          <Button className="h-12 min-w-40 sm:h-11" disabled={takes === null || state === "starting" || (full && state === "idle")} onClick={recording ? stop : start}>
            {recording ? <Square aria-hidden="true" /> : <Mic aria-hidden="true" />}
            {recording ? "Stop" : state === "starting" ? "Waiting for the microphone…" : "Record"}
          </Button>
          {recording && (
            <p aria-hidden="true" className="text-lg font-semibold tabular-nums">
              {formatElapsed(seconds)} <span className="text-sm font-normal text-muted-foreground">of {formatElapsed(MAX_SECONDS)}</span>
            </p>
          )}
        </div>
        <div aria-hidden="true" hidden={!recording} className="h-2 overflow-hidden rounded-full bg-muted">
          <div ref={bar} className="h-full origin-left bg-primary" style={{ transform: "scaleX(0)" }} />
        </div>
        <p role="status" className={`text-sm ${recording && quiet ? "text-destructive" : "text-muted-foreground"}`}>
          {recording
            ? quiet
              ? "No sound yet. Check that this is the microphone you are using, then sing or play closer to it."
              : "Recording. It stops by itself after 3 minutes."
            : full
              ? `You have ${MAX_TAKES} recordings. Delete one to record again.`
              : notice || "Recordings stay in this browser. Clearing browser data removes them."}
        </p>
      </section>

      <section aria-label="Reference notes" className="space-y-2 rounded-xl border bg-card p-4 md:flex md:items-center md:justify-between md:gap-4">
        <div>
          <h2 className="font-medium">Starting note</h2>
          <p className="text-sm text-muted-foreground">Hear a note, then sing it back.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {REFERENCE.map((note) => (
            <Button key={note} variant="outline" className="h-11 sm:h-11" disabled={recording} onClick={() => reference(note)}>
              <Play aria-hidden="true" /> {noteName(note)}
            </Button>
          ))}
        </div>
      </section>

      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {results.failed && <p role="alert" className="text-sm text-destructive">Today’s practice was not counted.</p>}

      {compare && (
        <section aria-labelledby="compare" className="space-y-3 rounded-xl border bg-card p-4">
          <div>
            <h2 id="compare" className="text-lg font-semibold">Compare</h2>
            <p className="text-sm text-muted-foreground">Play your first take, then your latest. Listen for what has changed.</p>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <figure className="space-y-2">
              <figcaption className="text-sm font-medium">First take · {when(compare.first.at)}</figcaption>
              <audio controls src={compare.first.url} className="w-full" aria-label={`First take from ${when(compare.first.at)}`} />
            </figure>
            <figure className="space-y-2">
              <figcaption className="text-sm font-medium">Latest · {when(compare.latest.at)}</figcaption>
              <audio controls src={compare.latest.url} className="w-full" aria-label={`Latest take from ${when(compare.latest.at)}`} />
            </figure>
          </div>
        </section>
      )}

      <section aria-labelledby="takes" className="space-y-2">
        <h2 id="takes" className="text-lg font-semibold">Your recordings</h2>
        {takes === null ? (
          <p role="status" className="text-sm text-muted-foreground">Loading recordings…</p>
        ) : newest.length === 0 ? (
          <div className="space-y-1 rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
            <p>None yet. Try one line of a song. Your first take is worth keeping to compare later.</p>
            <p>Example: sing the first line of a song you know, or play a scale, then press Stop.</p>
          </div>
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
