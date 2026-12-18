// src/features/voice/lib/audio.ts
/**
 * Turns a browser recording (webm, mp4, ogg) into the 16 kHz mono WAV the transcription endpoint
 * takes. Client-only: uses AudioContext to decode the recording.
 */
import { encodeWav, resample, TARGET_RATE } from "./wav";

/** Averages all channels into one mono track. */
function toMono(buffer: AudioBuffer): Float32Array {
  const length = buffer.length;
  const mono = new Float32Array(length);
  const channels = buffer.numberOfChannels;
  for (let c = 0; c < channels; c++) {
    const data = buffer.getChannelData(c);
    for (let i = 0; i < length; i++) mono[i] += data[i] / channels;
  }
  return mono;
}

export async function recordingToWav(recording: Blob): Promise<Blob> {
  const context = new AudioContext();
  try {
    const decoded = await context.decodeAudioData(await recording.arrayBuffer());
    const mono = resample(toMono(decoded), decoded.sampleRate, TARGET_RATE);
    return encodeWav(mono, TARGET_RATE);
  } finally {
    void context.close();
  }
}

/** The first MediaRecorder format this browser can record, or undefined to use its default. */
export function preferredRecordingType(): string | undefined {
  if (typeof MediaRecorder === "undefined") return undefined;
  const candidates = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];
  return candidates.find((type) => MediaRecorder.isTypeSupported(type));
}
