"use client";

// src/features/tools/speech-input/hooks/useSpeechInput.ts
/**
 * Voice input for text fields. Press start, speak, and the final transcript goes to onFinal so
 * the user can read and edit it before sending. Uses the browser's Web Speech API.
 */
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  describeRecognitionError,
  finalTranscript,
  getRecognitionCtor,
  isSpeechInputSupported,
  type RecognitionErrorEventLike,
  type RecognitionEventLike,
  type SpeechRecognitionLike,
} from "../lib/speech-recognition";

const noSubscribe = () => () => undefined;
const notSupportedOnServer = () => false;

export function useSpeechInput(onFinal: (text: string) => void) {
  const supported = useSyncExternalStore(noSubscribe, isSpeechInputSupported, notSupportedOnServer);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const onFinalRef = useRef(onFinal);

  useEffect(() => {
    onFinalRef.current = onFinal;
  }, [onFinal]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
      recognitionRef.current = null;
    };
  }, []);

  const start = useCallback(() => {
    const Ctor = getRecognitionCtor();
    if (!Ctor) {
      setError("Voice input is not supported in this browser. Try Chrome or Edge.");
      return;
    }
    setError(null);
    const recognition = new Ctor();
    recognition.lang = navigator.language || "en-US";
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.onresult = (event: RecognitionEventLike) => {
      const text = finalTranscript(event);
      if (text) onFinalRef.current(text);
    };
    recognition.onerror = (event: RecognitionErrorEventLike) => {
      const message = describeRecognitionError(event.error);
      if (message) setError(message);
    };
    recognition.onend = () => {
      if (recognitionRef.current === recognition) {
        recognitionRef.current = null;
        setListening(false);
      }
    };
    try {
      recognitionRef.current = recognition;
      recognition.start();
      setListening(true);
    } catch {
      recognitionRef.current = null;
      setError("Voice input could not start. Try again.");
    }
  }, []);

  const stop = useCallback(() => {
    recognitionRef.current?.stop();
  }, []);

  return { supported, listening, error, start, stop };
}
