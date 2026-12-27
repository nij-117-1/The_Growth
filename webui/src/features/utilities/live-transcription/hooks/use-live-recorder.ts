"use client";

// src/features/utilities/live-transcription/hooks/use-live-recorder.ts
/**
 * Microphone capture for Live Transcription. Audio is cut into speech segments (see
 * lib/segmenter.ts). Each segment is resampled to 16 kHz WAV and handed to the upload queue
 * (lib/upload-queue.ts). Leaving the page stops the microphone and keeps the queued audio.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { encodeWav, resample, TARGET_RATE } from "@/features/voice/lib/wav";
import { FRAME_MS, SPEECH_RMS, SpeechSegmenter, frameRms } from "../lib/segmenter";
import { micErrorMessage } from "../lib/mic-error";
import { acquireRecordingLock } from "../lib/recording-lock";
import { drain, enqueue, reserveIndex } from "../lib/upload-queue";

const WORKLET_URL = "/live-transcription/pcm-capture.js";
/** How long with no speech-level sound before the user is told to check the microphone. */
const QUIET_WARNING_MS = 10_000;

export type RecorderStatus = "idle" | "starting" | "listening" | "stopping";

interface Active {
  stream: MediaStream;
  context: AudioContext;
  source: MediaStreamAudioSourceNode;
  node: AudioWorkletNode;
  sink: GainNode;
  segmenter: SpeechSegmenter;
  send: (samples: Float32Array) => void;
  release: () => void;
  quietTimer: number;
}

/** Ask for 16 kHz. Some browsers cannot connect a microphone at that rate, so use theirs then. */
function openContext(stream: MediaStream) {
  const context = new AudioContext({ sampleRate: TARGET_RATE });
  try {
    return { context, source: context.createMediaStreamSource(stream) };
  } catch {
    void context.close();
    const fallback = new AudioContext();
    return { context: fallback, source: fallback.createMediaStreamSource(stream) };
  }
}

export function useLiveRecorder({ onError }: { onError: (message: string) => void }) {
  const [status, setStatus] = useState<RecorderStatus>("idle");
  const [quiet, setQuiet] = useState(false);
  const activeRef = useRef<Active | null>(null);
  const startingRef = useRef(false);
  const goneRef = useRef(false);
  const onErrorRef = useRef(onError);
  useEffect(() => {
    onErrorRef.current = onError;
  }, [onError]);

  /** Stops capture, sends the last words, and resolves once every queued segment is dealt with. */
  const stop = useCallback(async () => {
    const active = activeRef.current;
    if (!active) return;
    setStatus("stopping");
    activeRef.current = null;

    window.clearTimeout(active.quietTimer);
    active.node.port.onmessage = null;
    for (const segment of active.segmenter.flush()) active.send(segment);
    active.source.disconnect();
    active.node.disconnect();
    active.sink.disconnect();
    active.stream.getTracks().forEach((t) => {
      t.onended = null;
      t.stop();
    });
    void active.context.close();
    active.release();
    setQuiet(false);
    await drain();
    setStatus("idle");
  }, []);

  useEffect(() => {
    goneRef.current = false;
    return () => {
      goneRef.current = true;
      void stop();
    };
  }, [stop]);

  const start = useCallback(
    async (sessionId: string, savedMax: number): Promise<boolean> => {
      if (activeRef.current || startingRef.current) return false;
      if (!navigator.mediaDevices?.getUserMedia || typeof AudioWorkletNode === "undefined") {
        onErrorRef.current(
          window.isSecureContext
            ? "This browser cannot record audio. Use a current version of Chrome, Edge, Firefox or Safari."
            : "The browser only allows the microphone on a secure (https) address. Open this app over https.",
        );
        return false;
      }
      startingRef.current = true;
      setStatus("starting");
      let stream: MediaStream | null = null;
      let context: AudioContext | null = null;
      let release: (() => void) | null = null;
      try {
        release = await acquireRecordingLock();
        if (!release) {
          onErrorRef.current("Another tab is already recording. Stop it there first.");
          setStatus("idle");
          return false;
        }
        stream = await navigator.mediaDevices.getUserMedia({
          audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        });
        const opened = openContext(stream);
        context = opened.context;
        const { source } = opened;
        await context.audioWorklet.addModule(WORKLET_URL);
        await context.resume();
        // The user left the page while the permission prompt was open.
        if (goneRef.current) {
          stream.getTracks().forEach((t) => t.stop());
          void context.close();
          release();
          return false;
        }
        const node = new AudioWorkletNode(context, "pcm-capture");
        const sink = context.createGain();
        sink.gain.value = 0;
        source.connect(node);
        node.connect(sink).connect(context.destination);

        const rate = context.sampleRate;
        const frameSize = Math.round((rate * FRAME_MS) / 1000);
        let pending = new Float32Array(0);
        let heard = false;
        const active: Active = {
          stream,
          context,
          source,
          node,
          sink,
          release,
          segmenter: new SpeechSegmenter(),
          send: (samples) =>
            enqueue({
              sessionId,
              index: reserveIndex(sessionId, savedMax),
              wav: encodeWav(resample(samples, rate, TARGET_RATE), TARGET_RATE),
            }),
          quietTimer: window.setTimeout(() => {
            if (!heard) setQuiet(true);
          }, QUIET_WARNING_MS),
        };
        activeRef.current = active;

        node.port.onmessage = (event: MessageEvent<Float32Array>) => {
          const chunk = event.data;
          const merged = new Float32Array(pending.length + chunk.length);
          merged.set(pending);
          merged.set(chunk, pending.length);
          let offset = 0;
          while (merged.length - offset >= frameSize) {
            const frame = new Float32Array(merged.subarray(offset, offset + frameSize));
            offset += frameSize;
            if (!heard && frameRms(frame) >= SPEECH_RMS) {
              heard = true;
              setQuiet(false);
            }
            for (const segment of active.segmenter.push(frame)) active.send(segment);
          }
          pending = merged.slice(offset);
        };
        // Unplugged, or permission withdrawn while recording.
        stream.getAudioTracks().forEach((track) => {
          track.onended = () => {
            onErrorRef.current("The microphone stopped working, so recording ended. What was heard is being saved.");
            void stop();
          };
        });
        setStatus("listening");
        return true;
      } catch (error) {
        stream?.getTracks().forEach((t) => t.stop());
        void context?.close();
        release?.();
        setStatus("idle");
        onErrorRef.current(micErrorMessage(error));
        return false;
      } finally {
        startingRef.current = false;
      }
    },
    [stop],
  );

  return { status, quiet, start, stop };
}
