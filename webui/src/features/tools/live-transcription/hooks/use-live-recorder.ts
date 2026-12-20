"use client";

// src/features/tools/live-transcription/hooks/use-live-recorder.ts
/**
 * Microphone capture for Live Transcription. Audio is cut into speech segments (see
 * lib/segmenter.ts). Each segment is resampled to 16 kHz WAV and uploaded in order to the segment
 * route, which transcribes it and saves it to the session.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { FRAME_MS, SpeechSegmenter } from "../lib/segmenter";
import { encodeWav, resample, TARGET_RATE } from "@/features/voice/lib/wav";
import type { SegmentResponse, TranscriptSegment } from "../types";

export const SEGMENT_ROUTE = "/api/live-transcription/segments";
const WORKLET_URL = "/live-transcription/pcm-capture.js";

export type RecorderStatus = "idle" | "starting" | "listening" | "stopping";

interface Options {
  onSegment: (sessionId: string, segment: TranscriptSegment) => void;
  onError: (message: string) => void;
}

interface Active {
  sessionId: string;
  stream: MediaStream;
  context: AudioContext;
  source: MediaStreamAudioSourceNode;
  node: AudioWorkletNode;
  sink: GainNode;
  segmenter: SpeechSegmenter;
  pending: Float32Array;
  frameSize: number;
  nextIndex: number;
  queue: Promise<void>;
}

export function useLiveRecorder({ onSegment, onError }: Options) {
  const [status, setStatus] = useState<RecorderStatus>("idle");
  const [queued, setQueued] = useState(0);
  const activeRef = useRef<Active | null>(null);
  const onSegmentRef = useRef(onSegment);
  const onErrorRef = useRef(onError);
  useEffect(() => {
    onSegmentRef.current = onSegment;
    onErrorRef.current = onError;
  }, [onSegment, onError]);

  const upload = useCallback((sessionId: string, index: number, samples: Float32Array, rate: number) => {
    const wav = encodeWav(resample(samples, rate, TARGET_RATE), TARGET_RATE);
    const form = new FormData();
    form.append("file", wav, `segment-${index}.wav`);
    form.append("sessionId", sessionId);
    form.append("index", String(index));
    return fetch(SEGMENT_ROUTE, { method: "POST", body: form, credentials: "same-origin" });
  }, []);

  /** Uploads run one at a time, in order. Failures are reported and do not stop the recording. */
  const enqueue = useCallback(
    (active: Active, samples: Float32Array) => {
      const index = active.nextIndex++;
      setQueued((n) => n + 1);
      active.queue = active.queue
        .then(async () => {
          const response = await upload(active.sessionId, index, samples, active.context.sampleRate);
          if (response.status === 422) return; // The model heard no words. Nothing to save.
          const body = (await response.json().catch(() => ({}))) as Partial<SegmentResponse> & { error?: string };
          if (!response.ok || !body.segment) {
            onErrorRef.current(body.error ?? `Segment ${index + 1} could not be transcribed.`);
            return;
          }
          onSegmentRef.current(active.sessionId, body.segment);
        })
        .catch(() => {
          onErrorRef.current("Lost connection while saving a segment. Check your network.");
        })
        .finally(() => setQueued((n) => n - 1));
    },
    [upload],
  );

  const start = useCallback(
    async (sessionId: string, startIndex: number): Promise<boolean> => {
      if (activeRef.current) return false;
      setStatus("starting");
      let stream: MediaStream | null = null;
      let context: AudioContext | null = null;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        });
        // Ask for 16 kHz. Browsers that refuse fall back to their rate, and segments are resampled.
        context = new AudioContext({ sampleRate: TARGET_RATE });
        await context.audioWorklet.addModule(WORKLET_URL);
        const source = context.createMediaStreamSource(stream);
        const node = new AudioWorkletNode(context, "pcm-capture");
        const sink = context.createGain();
        sink.gain.value = 0;
        source.connect(node);
        node.connect(sink).connect(context.destination);

        const frameSize = Math.round((context.sampleRate * FRAME_MS) / 1000);
        const active: Active = {
          sessionId,
          stream,
          context,
          source,
          node,
          sink,
          segmenter: new SpeechSegmenter(),
          pending: new Float32Array(0),
          frameSize,
          nextIndex: startIndex,
          queue: Promise.resolve(),
        };
        activeRef.current = active;

        node.port.onmessage = (event: MessageEvent<Float32Array>) => {
          const chunk = event.data;
          const merged = new Float32Array(active.pending.length + chunk.length);
          merged.set(active.pending);
          merged.set(chunk, active.pending.length);
          let offset = 0;
          while (merged.length - offset >= active.frameSize) {
            const frame = merged.subarray(offset, offset + active.frameSize);
            offset += active.frameSize;
            for (const segment of active.segmenter.push(new Float32Array(frame))) enqueue(active, segment);
          }
          active.pending = merged.slice(offset);
        };
        setStatus("listening");
        return true;
      } catch (error) {
        stream?.getTracks().forEach((t) => t.stop());
        void context?.close();
        activeRef.current = null;
        setStatus("idle");
        const denied = error instanceof DOMException && error.name === "NotAllowedError";
        onErrorRef.current(
          denied
            ? "Microphone access was blocked. Allow it in the browser and try again."
            : "Could not start the microphone. Check that a microphone is connected.",
        );
        return false;
      }
    },
    [enqueue],
  );

  /** Stops capture, sends the last words, and resolves once every queued segment is saved. */
  const stop = useCallback(async () => {
    const active = activeRef.current;
    if (!active) return;
    setStatus("stopping");
    activeRef.current = null;

    active.node.port.onmessage = null;
    for (const segment of active.segmenter.flush()) enqueue(active, segment);
    active.source.disconnect();
    active.node.disconnect();
    active.sink.disconnect();
    active.stream.getTracks().forEach((t) => t.stop());
    await active.queue;
    await active.context.close();
    setStatus("idle");
  }, [enqueue]);

  return { status, queued, start, stop, isRecording: status === "listening" };
}
