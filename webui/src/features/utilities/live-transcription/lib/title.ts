// src/features/utilities/live-transcription/lib/title.ts
import { toSessionName } from "@/features/sessions/lib/session-name";
import type { TranscriptSession } from "../types";

/**
 * The title to show: an untitled recording is named after its first spoken words.
 * Only the automatic "Session <date>, <time>" title is replaced, so a title the user set stays.
 */
export function titleFromFirstWords(session: TranscriptSession): string {
  if (!/^Session \d{1,2} \w+ \d{4}, \d{2}:\d{2}$/.test(session.title)) return session.title;
  return toSessionName(session.segments[0]?.text) ?? session.title;
}
