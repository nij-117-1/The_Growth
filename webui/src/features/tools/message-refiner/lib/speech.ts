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

export function speakText(text: string): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    toast.error("Read aloud is not supported in this browser.");
    return;
  }
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
}
