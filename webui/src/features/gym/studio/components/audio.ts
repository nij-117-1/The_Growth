"use client";
/** One Web Audio context per tool, created on the first press and closed on leaving. */
import { useCallback, useEffect, useRef } from "react";

export function useAudio() {
  const ref = useRef<AudioContext | null>(null);
  useEffect(
    () => () => {
      void ref.current?.close();
      ref.current = null;
    },
    [],
  );
  /** Returns null when the browser has no Web Audio. Call it from a press handler. */
  return useCallback(() => {
    try {
      ref.current ??= new AudioContext();
      if (ref.current.state === "suspended") void ref.current.resume();
      return ref.current;
    } catch {
      return null;
    }
  }, []);
}

export function tone(context: AudioContext, frequency: number, at: number, length: number, volume = 0.25) {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = "triangle";
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(volume, at + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.001, at + length);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start(at);
  oscillator.stop(at + length + 0.05);
  return oscillator;
}
