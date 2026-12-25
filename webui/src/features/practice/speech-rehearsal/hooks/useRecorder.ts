/** Records the microphone into memory. Nothing is uploaded; the caller decides what to keep. */
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { preferredRecordingType } from "@/features/voice/lib/audio";

export function useRecorder(maxSeconds: number, onDone: (blob: Blob, seconds: number) => void) {
  const [state, setState] = useState<"idle" | "starting" | "recording">("idle");
  const [error, setError] = useState("");
  const recorder = useRef<MediaRecorder | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const alive = useRef(true);
  const done = useRef(onDone);

  useEffect(() => {
    done.current = onDone;
  }, [onDone]);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      window.clearTimeout(timer.current);
      const active = recorder.current;
      if (!active) return;
      active.onstop = null;
      active.stream.getTracks().forEach((track) => track.stop());
    };
  }, []);

  const stop = useCallback(() => {
    if (recorder.current?.state === "recording") recorder.current.stop();
  }, []);

  const start = useCallback(async () => {
    setError("");
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError("This browser cannot record here. Recording needs a secure (https) address.");
      return;
    }
    setState("starting");
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: false } });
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
    const began = Date.now();
    active.ondataavailable = (event) => chunks.push(event.data);
    active.onstop = () => {
      window.clearTimeout(timer.current);
      stream.getTracks().forEach((track) => track.stop());
      recorder.current = null;
      setState("idle");
      done.current(new Blob(chunks, { type: active.mimeType }), (Date.now() - began) / 1000);
    };
    recorder.current = active;
    active.start();
    timer.current = window.setTimeout(stop, maxSeconds * 1000);
    setState("recording");
  }, [maxSeconds, stop]);

  return { state, error, start, stop };
}
