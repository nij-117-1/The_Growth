// src/features/linguistic/idioms/lib/speak.ts
/**
 * Reads an idiom aloud with the browser's speech synthesis. Nothing is sent to
 * a server. The language tag picks a matching voice when the browser has one.
 */
"use client";

import { toast } from "sonner";

const LANGUAGE_TAGS: Record<string, string> = {
  arabic: "ar-SA",
  chinese: "zh-CN",
  mandarin: "zh-CN",
  dutch: "nl-NL",
  english: "en-US",
  french: "fr-FR",
  german: "de-DE",
  hindi: "hi-IN",
  italian: "it-IT",
  japanese: "ja-JP",
  korean: "ko-KR",
  portuguese: "pt-BR",
  russian: "ru-RU",
  spanish: "es-ES",
  turkish: "tr-TR",
};

export function speakIdiom(text: string, targetLanguage: string): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    toast.error("Read aloud is not supported in this browser.");
    return;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  const tag = LANGUAGE_TAGS[targetLanguage.trim().toLowerCase()];
  if (tag) utterance.lang = tag;
  window.speechSynthesis.speak(utterance);
}
