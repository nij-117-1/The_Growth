// src/features/utilities/live-transcription/types.ts
/** Shared types for Live Transcription. Safe to import on the server and in client components. */
import { z } from "zod";

export interface TranscriptSegment {
  /** Position in the session. Assigned when the audio is cut, so order survives out-of-order replies. */
  index: number;
  text: string;
  /** Language the model detected for this segment, or null when the endpoint did not report one. */
  language: string | null;
  createdAt: string;
}

export const notesSchema = z.object({
  summary: z.string(),
  keyPoints: z.array(z.string()),
  actionItems: z.array(z.string()),
  openQuestions: z.array(z.string()),
});

export type SessionNotes = z.infer<typeof notesSchema> & { generatedAt: string };

export interface TranscriptSession {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  segments: TranscriptSegment[];
  notes: SessionNotes | null;
}

export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };

/** Response of the segment upload route. */
export interface SegmentResponse {
  segment: TranscriptSegment;
  model: string;
}
