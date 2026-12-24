// src/features/tools/counters/lib/beep.ts
/** A short three-tone alarm made with Web Audio, so no sound file is needed. */

let context: AudioContext | null = null;

/** Call from a click (Start), so the browser allows sound later. */
export function primeBeep(): void {
  try {
    context ??= new AudioContext();
    void context.resume();
  } catch {
    // No audio support. The toast and notification still work.
  }
}

/** True once a click in this tab has unlocked sound. */
export function canBeep(): boolean {
  return context?.state === "running";
}

export function playBeep(): void {
  if (!context || context.state !== "running") return;
  for (const delay of [0, 0.35, 0.7]) {
    const at = context.currentTime + delay;
    const tone = context.createOscillator();
    const gain = context.createGain();
    tone.frequency.value = 880;
    gain.gain.setValueAtTime(0.2, at);
    gain.gain.exponentialRampToValueAtTime(0.001, at + 0.25);
    tone.connect(gain).connect(context.destination);
    tone.start(at);
    tone.stop(at + 0.25);
  }
}
