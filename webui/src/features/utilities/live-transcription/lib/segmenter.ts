// src/features/utilities/live-transcription/lib/segmenter.ts
/**
 * Cuts a live microphone stream into speech segments. Pure logic, no browser APIs, so it can be
 * reasoned about and tested on its own.
 *
 * A segment opens at the first loud frame (with a short pre-roll so the first sound is kept) and
 * closes after a run of silence, or when it reaches the maximum length. Segments with too little
 * speech are dropped, so room noise never reaches the model.
 */

export const FRAME_MS = 20;
export const SPEECH_RMS = 0.012;
export const SILENCE_END_MS = 700;
export const MAX_SEGMENT_MS = 15_000;
export const MIN_SPEECH_MS = 400;
export const PREROLL_MS = 300;
export const TAIL_MS = 200;

export function frameRms(frame: Float32Array): number {
  let sum = 0;
  for (let i = 0; i < frame.length; i++) sum += frame[i] * frame[i];
  return Math.sqrt(sum / Math.max(frame.length, 1));
}

export class SpeechSegmenter {
  private readonly framesFor = (ms: number) => Math.max(1, Math.round(ms / FRAME_MS));
  private preroll: Float32Array[] = [];
  private active = false;
  private frames: Float32Array[] = [];
  private speechFrames = 0;
  private silentRun = 0;

  /** Feed one frame of FRAME_MS audio. Returns any segments that finished on this frame. */
  push(frame: Float32Array): Float32Array[] {
    const loud = frameRms(frame) >= SPEECH_RMS;

    if (!this.active) {
      this.preroll.push(frame);
      const keep = this.framesFor(PREROLL_MS);
      if (this.preroll.length > keep) this.preroll.splice(0, this.preroll.length - keep);
      if (loud) {
        this.active = true;
        this.frames = [...this.preroll];
        this.preroll = [];
        this.speechFrames = 1;
        this.silentRun = 0;
      }
      return [];
    }

    this.frames.push(frame);
    if (loud) {
      this.speechFrames++;
      this.silentRun = 0;
    } else {
      this.silentRun++;
    }

    const ended = this.silentRun >= this.framesFor(SILENCE_END_MS);
    const tooLong = this.frames.length >= this.framesFor(MAX_SEGMENT_MS);
    return ended || tooLong ? this.close() : [];
  }

  /** Ends any open segment, for example when recording stops. */
  flush(): Float32Array[] {
    return this.active ? this.close() : [];
  }

  private close(): Float32Array[] {
    const frames = this.frames;
    const speechMs = this.speechFrames * FRAME_MS;
    const trailingExtra = this.silentRun - this.framesFor(TAIL_MS);
    if (trailingExtra > 0) frames.splice(frames.length - trailingExtra, trailingExtra);

    this.active = false;
    this.frames = [];
    this.preroll = [];
    this.speechFrames = 0;
    this.silentRun = 0;

    if (speechMs < MIN_SPEECH_MS) return [];
    return [concat(frames)];
  }
}

function concat(frames: Float32Array[]): Float32Array {
  const total = frames.reduce((n, f) => n + f.length, 0);
  const out = new Float32Array(total);
  let offset = 0;
  for (const f of frames) {
    out.set(f, offset);
    offset += f.length;
  }
  return out;
}
