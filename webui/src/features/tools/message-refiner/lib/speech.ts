// src/features/tools/message-refiner/lib/speech.ts
// Browser helpers for the copy and read-aloud buttons. Client-only.
import { toast } from "sonner";

export async function copyText(text: string, label: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(`${label} copied.`);
  } catch {
    toast.error("Could not copy. Select the text and copy it instead.");
  }
}

/** Reads the text aloud. Returns false when the browser cannot speak. `onDone` runs when speech ends or is stopped. */
export function speakText(text: string, onDone: () => void): boolean {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    toast.error("Read aloud is not supported in this browser.");
    return false;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.onend = onDone;
  utterance.onerror = onDone;
  window.speechSynthesis.speak(utterance);
  return true;
}

/** Stops any read-aloud in progress. Safe to call when nothing is playing or speech is unsupported. */
export function stopSpeaking(): void {
  if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
}
