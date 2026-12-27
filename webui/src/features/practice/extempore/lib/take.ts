// src/features/practice/extempore/lib/take.ts
/**
 * One Extempore take as kept in this browser: audio, topic, timing, transcript, self-rating and AI
 * rating. Client-only. Also maps takes made in the old Speech Rehearsal so they are not lost.
 */
import type { Take } from "@/features/gym/studio/lib/takes";
import { longPauses } from "../../speech-rehearsal/lib/analyse";
import type { ExtemporeRating, Scores } from "./rating";

export type TopicSource = "ai" | "own" | "story";

export interface Topic {
  text: string;
  source: TopicSource;
  /** One line on a way in, from the AI or from the story's point. */
  angle?: string;
  storyId?: string;
}

export interface ExtemporeTake extends Take {
  topic: string;
  source: TopicSource;
  /** Spoken length in seconds. */
  seconds: number;
  /** Length the speaker set, in seconds. */
  targetSeconds: number;
  prepSeconds: number;
  /** Pauses of 2 seconds or more, or null when the browser could not measure them. */
  pauses: number[] | null;
  transcript?: string;
  self?: { scores: Partial<Scores>; note: string };
  /** The AI rating, and the transcript it was based on, so an edit marks it out of date. */
  ai?: { rating: ExtemporeRating; ratedAt: string; basis: string };
  /** True for takes from the old Speech Rehearsal. They keep audio and transcript only. */
  legacy?: boolean;
}

export const takesKey = (owner: string) => `extempore:${owner}`;
export const legacyTakesKey = (owner: string) => `speech:${owner}`;

/** A take as the old Speech Rehearsal stored it. */
export interface LegacyRehearsal extends Take {
  seconds: number;
  target: number;
  goal: string;
  pauses: number[] | null;
  transcript?: string;
  drill?: boolean;
}

export function fromLegacy(take: LegacyRehearsal): ExtemporeTake {
  return {
    id: take.id,
    owner: take.owner,
    at: take.at,
    blob: take.blob,
    topic: take.drill ? `Opening drill: ${take.goal}` : take.goal,
    source: "own",
    seconds: take.seconds,
    targetSeconds: take.target,
    prepSeconds: 0,
    pauses: take.pauses,
    transcript: take.transcript,
    legacy: true,
  };
}

/** Rough pauses from the audio. Runs in the browser; nothing is uploaded. */
export async function measurePauses(blob: Blob): Promise<number[] | null> {
  const context = new AudioContext();
  try {
    const audio = await context.decodeAudioData(await blob.arrayBuffer());
    return longPauses(audio.getChannelData(0), audio.sampleRate);
  } catch {
    return null;
  } finally {
    void context.close();
  }
}
