/**
 * Why Record cannot be pressed right now, in plain words. Null means it can be pressed.
 * Shown next to the button, so a disabled control always says what to do.
 */
export interface RecordBlockInput {
  transcriptionReady: boolean;
  /** The saved sessions are still loading from the server. */
  syncing: boolean;
  /** A different session is recording in this tab. */
  recordingElsewhere: boolean;
}

export function recordBlockedReason({ transcriptionReady, syncing, recordingElsewhere }: RecordBlockInput): string | null {
  if (!transcriptionReady) return "Record is off until transcription is set up in AI Settings.";
  if (recordingElsewhere) return "Another session is recording. Stop it first.";
  if (syncing) return "Loading your sessions. Record will be ready in a moment.";
  return null;
}
