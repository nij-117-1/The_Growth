// src/features/tools/speech-input/lib/speech-recognition.ts
/**
 * Browser speech recognition (Web Speech API). Client-only. Replaces the React Native app's
 * recording + speech-model upload: the browser's own speech service turns speech into text,
 * so no audio or API key is sent from this app.
 */

export interface RecognitionAlternativeLike {
  transcript: string;
}

export interface RecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: RecognitionAlternativeLike;
}

export interface RecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<RecognitionResultLike>;
}

export interface RecognitionErrorEventLike {
  error: string;
}

export interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: RecognitionEventLike) => void) | null;
  onerror: ((event: RecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type RecognitionCtor = new () => SpeechRecognitionLike;

export function getRecognitionCtor(): RecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const scope = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return scope.SpeechRecognition ?? scope.webkitSpeechRecognition ?? null;
}

export function isSpeechInputSupported(): boolean {
  return getRecognitionCtor() !== null;
}

/** Joins the final transcripts from one result event. Pure. */
export function finalTranscript(event: RecognitionEventLike): string {
  let text = "";
  for (let index = event.resultIndex; index < event.results.length; index += 1) {
    const result = event.results[index];
    if (result.isFinal && result[0]) text += result[0].transcript;
  }
  return text.trim();
}

/** Turns a Web Speech error code into a message. Returns "" when nothing should be shown. Pure. */
export function describeRecognitionError(code: string): string {
  switch (code) {
    case "aborted":
      return "";
    case "not-allowed":
    case "service-not-allowed":
      return "Microphone access was blocked. Allow it in your browser settings.";
    case "no-speech":
      return "No speech was heard. Try again, a little closer to the microphone.";
    case "audio-capture":
      return "No microphone was found.";
    case "network":
      return "The browser's speech service could not be reached.";
    default:
      return `Speech input failed (${code}).`;
  }
}
