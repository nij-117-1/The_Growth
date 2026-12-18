// src/features/voice/index.ts
/**
 * Voice controls for any screen. Import from "@/features/voice" in client components.
 *   - VoiceTextarea / VoiceInput: text fields with a mic (speech to text)
 *   - ListenButton: a speaker control for a response (text to speech)
 *   - VoiceProvider / useVoiceStatus: whether transcription and TTS are set up (see the layout)
 */
export { VoiceTextarea, VoiceInput } from "./components/VoiceFields";
export { MicButton } from "./components/MicButton";
export { ListenButton } from "./components/ListenButton";
export { VoiceProvider, useVoiceStatus, type VoiceStatus } from "./context/voice-context";
