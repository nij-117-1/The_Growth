"use client";

// src/features/utilities/text-to-speech/lib/browser-speech.ts
/**
 * Reads text aloud with the browser's speech synthesis (Web Speech API). Client-only.
 * Replaces the React Native app's remote speech model: no API key or audio file is involved.
 * Long text is spoken passage by passage (see parts.ts). Also used by the Chatbot.
 */
import { toSpeechParts } from "./parts";

let current: SpeechSynthesisUtterance | null = null;

export function isSpeechOutputSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined";
}

export function listVoices(): SpeechSynthesisVoice[] {
  return isSpeechOutputSupported() ? window.speechSynthesis.getVoices() : [];
}

interface SpeakOptions {
  voiceURI?: string;
  /** Playback speed, 1 by default. */
  rate?: number;
  /** Index of the passage to start at, to resume after a pause. */
  from?: number;
  /** Called as each passage starts, with its index and the number of passages. */
  onPart?: (index: number, total: number) => void;
  onEnd?: () => void;
  onError?: (message: string) => void;
}

export function speakText(text: string, options: SpeakOptions = {}): void {
  if (!isSpeechOutputSupported()) {
    options.onError?.("Read-aloud is not supported in this browser.");
    return;
  }
  window.speechSynthesis.cancel();
  const parts = toSpeechParts(text);
  const voice = options.voiceURI ? listVoices().find((item) => item.voiceURI === options.voiceURI) : undefined;

  const speakPart = (index: number) => {
    if (index >= parts.length) {
      current = null;
      options.onEnd?.();
      return;
    }
    const utterance = new SpeechSynthesisUtterance(parts[index]);
    if (voice) utterance.voice = voice;
    utterance.rate = options.rate ?? 1;
    // Callbacks from an utterance that was replaced or stopped must not change the UI,
    // because the newer utterance may still be speaking.
    utterance.onend = () => {
      if (current === utterance) speakPart(index + 1);
    };
    utterance.onerror = (event) => {
      if (current !== utterance) return;
      current = null;
      // "interrupted" and "canceled" happen when the user stops playback on purpose.
      if (event.error === "interrupted" || event.error === "canceled") return;
      options.onError?.("The browser could not read this text aloud. Try another voice.");
    };
    current = utterance;
    options.onPart?.(index, parts.length);
    window.speechSynthesis.speak(utterance);
  };

  speakPart(options.from ?? 0);
}

export function stopSpeaking(): void {
  current = null;
  if (isSpeechOutputSupported()) window.speechSynthesis.cancel();
}
