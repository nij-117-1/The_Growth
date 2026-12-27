/**
 * Only one tab may record at a time. Two tabs writing to one session would claim the same
 * positions, and the server keeps only the first segment for a position.
 * Returns a release function, or null when another tab is recording.
 */
export function acquireRecordingLock(): Promise<(() => void) | null> {
  // Web Locks need a secure context. Without them, recording is still allowed.
  if (!navigator.locks) return Promise.resolve(() => {});
  return new Promise((resolve) => {
    void navigator.locks.request("live-transcription-recording", { ifAvailable: true }, (lock) => {
      if (!lock) {
        resolve(null);
        return;
      }
      return new Promise<void>((release) => resolve(() => release()));
    });
  });
}
