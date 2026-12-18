// src/features/voice/hooks/use-voice-input.ts
/**
 * Records one spoken phrase from the microphone and transcribes it on the server. Press once to
 * start, press again to stop; the transcript goes to onText. Recording stops by itself after
 * MAX_SECONDS so a forgotten mic cannot run on.
 */
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { preferredRecordingType, recordingToWav } from "../lib/audio";

export const TRANSCRIBE_ROUTE = "/api/voice/transcribe";
const MAX_SECONDS = 120;

export type VoiceInputState = "idle" | "recording" | "transcribing";

interface Options {
  onText: (text: string) => void;
  onError: (message: string) => void;
}

export function useVoiceInput({ onText, onError }: Options) {
  const [state, setState] = useState<VoiceInputState>("idle");
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onTextRef = useRef(onText);
  const onErrorRef = useRef(onError);

  useEffect(() => {
    onTextRef.current = onText;
    onErrorRef.current = onError;
  }, [onText, onError]);

  const releaseStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;
  }, []);

  // Stop the microphone if the control unmounts mid-recording.
  useEffect(() => {
    return () => {
      if (recorderRef.current?.state === "recording") recorderRef.current.stop();
      releaseStream();
    };
  }, [releaseStream]);

  const finish = useCallback(async (recording: Blob) => {
    setState("transcribing");
    try {
      const wav = await recordingToWav(recording);
      const form = new FormData();
      form.append("file", wav, "speech.wav");
      const response = await fetch(TRANSCRIBE_ROUTE, { method: "POST", body: form, credentials: "same-origin" });
      const body = (await response.json().catch(() => ({}))) as { text?: string; error?: string };
      if (response.status === 422) {
        onErrorRef.current(body.error ?? "No speech was heard.");
      } else if (!response.ok || !body.text) {
        onErrorRef.current(body.error ?? "Voice input failed. Try again.");
      } else {
        onTextRef.current(body.text);
      }
    } catch {
      onErrorRef.current("Could not process the recording. Check your connection and try again.");
    } finally {
      setState("idle");
    }
  }, []);

  const start = useCallback(async () => {
    if (recorderRef.current) return;
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      onErrorRef.current("This browser cannot record audio.");
      return;
    }
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } });
    } catch (error) {
      const denied = error instanceof DOMException && error.name === "NotAllowedError";
      onErrorRef.current(
        denied ? "Microphone access was blocked. Allow it in the browser and try again." : "Could not start the microphone. Check that one is connected.",
      );
      return;
    }

    const type = preferredRecordingType();
    const recorder = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
    chunksRef.current = [];
    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) chunksRef.current.push(event.data);
    };
    recorder.onstop = () => {
      const recording = new Blob(chunksRef.current, { type: recorder.mimeType || type || "audio/webm" });
      chunksRef.current = [];
      recorderRef.current = null;
      releaseStream();
      void finish(recording);
    };

    streamRef.current = stream;
    recorderRef.current = recorder;
    recorder.start();
    timerRef.current = setTimeout(() => recorderRef.current?.state === "recording" && recorderRef.current.stop(), MAX_SECONDS * 1000);
    setState("recording");
  }, [finish, releaseStream]);

  const stop = useCallback(() => {
    if (recorderRef.current?.state === "recording") recorderRef.current.stop();
  }, []);

  const toggle = useCallback(() => {
    if (state === "recording") stop();
    else if (state === "idle") void start();
  }, [state, start, stop]);

  return { state, toggle };
}
