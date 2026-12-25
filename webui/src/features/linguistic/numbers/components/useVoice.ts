/** Whether this browser has a voice for the language. */
"use client";

import { useSyncExternalStore } from "react";

/** "unknown": the list is empty, which some browsers report even though they can speak. */
export type VoiceState = "ready" | "missing" | "unknown" | "unsupported";

function subscribe(listener: () => void) {
  const synth = window.speechSynthesis;
  synth?.addEventListener("voiceschanged", listener);
  return () => synth?.removeEventListener("voiceschanged", listener);
}

export function useVoice(tag: string): VoiceState {
  return useSyncExternalStore<VoiceState>(
    subscribe,
    () => {
      if (!window.speechSynthesis) return "unsupported";
      const voices = window.speechSynthesis.getVoices();
      if (voices.length === 0) return "unknown";
      const prefix = tag.split("-")[0];
      return voices.some((voice) => voice.lang.toLowerCase().split(/[-_]/)[0] === prefix) ? "ready" : "missing";
    },
    () => "unknown",
  );
}
