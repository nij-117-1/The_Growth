// src/features/voice/lib/status.ts
/**
 * Server-side: whether the signed-in user has transcription and text-to-speech set up in AI
 * Settings. Never throws, so a settings problem only hides the voice controls.
 */
import "server-only";
import { getSpeechSettings } from "@/features/ai/actions/speech";
import type { VoiceStatus } from "../context/voice-context";

export async function getVoiceStatus(): Promise<VoiceStatus> {
  const result = await getSpeechSettings();
  if (!result.ok) return { transcription: false, tts: false };
  return {
    transcription: result.data.transcription.configured,
    tts: result.data.tts.configured,
  };
}
