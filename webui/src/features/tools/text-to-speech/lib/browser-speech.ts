"use client";

// src/features/tools/text-to-speech/lib/browser-speech.ts
/**
 * Reads text aloud with the browser's speech synthesis (Web Speech API). Client-only.
 * Replaces the React Native app's remote speech model: no API key or audio file is involved.
 */

let current: SpeechSynthesisUtterance | null = null;

export function isSpeechOutputSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined";
}

export function listVoices(): SpeechSynthesisVoice[] {
  return isSpeechOutputSupported() ? window.speechSynthesis.getVoices() : [];
}

interface SpeakOptions {
  voiceURI?: string;
  onEnd?: () => void;
  onError?: (message: string) => void;
}

export function speakText(text: string, options: SpeakOptions = {}): void {
  if (!isSpeechOutputSupported()) {
    options.onError?.("Read-aloud is not supported in this browser.");
    return;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  const voice = options.voiceURI ? listVoices().find((item) => item.voiceURI === options.voiceURI) : undefined;
  if (voice) utterance.voice = voice;
  // Callbacks from an utterance that was replaced or stopped must not change the UI,
  // because the newer utterance may still be speaking.
  utterance.onend = () => {
    if (current !== utterance) return;
    current = null;
    options.onEnd?.();
  };
  utterance.onerror = (event) => {
    if (current !== utterance) return;
    current = null;
    // "interrupted" and "canceled" happen when the user stops playback on purpose.
    if (event.error === "interrupted" || event.error === "canceled") return;
    options.onError?.("The browser could not read this text aloud.");
  };
  current = utterance;
  window.speechSynthesis.speak(utterance);
}

export function stopSpeaking(): void {
  current = null;
  if (isSpeechOutputSupported()) window.speechSynthesis.cancel();
}
