/** Pure helpers for the recorder: the live input level, the elapsed time, and the quiet-input check. */

/** Loudness of one block of samples on a 0 to 1 scale. Quiet voices fill part of the bar; full scale reaches 1. */
export function inputLevel(samples: ArrayLike<number>): number {
  if (samples.length === 0) return 0;
  let sum = 0;
  for (let i = 0; i < samples.length; i++) sum += samples[i] * samples[i];
  const rms = Math.sqrt(sum / samples.length);
  return Math.min(1, rms * 4);
}

/** m:ss for a count of seconds. Negative or fractional input is clamped to whole seconds from zero. */
export function formatElapsed(seconds: number): string {
  const whole = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(whole / 60);
  return `${minutes}:${String(whole % 60).padStart(2, "0")}`;
}

/** True when the take has run for a few seconds and the loudest level seen is still near silence. */
export function silentSoFar(peak: number, seconds: number): boolean {
  return seconds >= 5 && peak < 0.01;
}
