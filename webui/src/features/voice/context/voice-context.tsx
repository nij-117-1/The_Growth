// src/features/voice/context/voice-context.tsx
/**
 * Tells voice controls whether this user has set up transcription (mic) and text-to-speech
 * (listen). The authenticated layout reads the status on the server and passes it down, so
 * controls render correctly on first paint.
 */
"use client";

import { createContext, useContext, type ReactNode } from "react";

export interface VoiceStatus {
  transcription: boolean;
  tts: boolean;
}

const NOT_SET_UP: VoiceStatus = { transcription: false, tts: false };
const VoiceContext = createContext<VoiceStatus>(NOT_SET_UP);

export function VoiceProvider({ status, children }: { status: VoiceStatus; children: ReactNode }) {
  return <VoiceContext.Provider value={status}>{children}</VoiceContext.Provider>;
}

export function useVoiceStatus(): VoiceStatus {
  return useContext(VoiceContext);
}
