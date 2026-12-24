// src/features/voice/components/ListenButton.tsx
/**
 * Speaker control for a response. Press to hear the text read aloud, press again to stop.
 * Uses the user's text-to-speech voice when set up, otherwise the browser's voice.
 */
"use client";

import { useEffect, useSyncExternalStore, useId } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useVoiceStatus } from "../context/voice-context";
import { speechLang } from "../lib/speech-lang";
import { getSpeakingId, speak, stopSpeaking, subscribeSpeaking } from "../lib/speaker";

interface Props {
  /** The text to read. Markdown is cleaned up before it is spoken. */
  text: string;
  /** Visible name for the response, for example "Answer". Used in the accessible label. */
  label?: string;
  className?: string;
  /** Language name of the text, for example "Japanese". Picks the matching browser voice. */
  language?: string;
  /** Playback speed, 1 by default. */
  rate?: number;
  /** Visible button text while idle. */
  caption?: string;
}

export function ListenButton({ text, label = "response", className, language, rate, caption = "Listen" }: Props) {
  const id = useId();
  const { tts } = useVoiceStatus();
  const speakingId = useSyncExternalStore(subscribeSpeaking, getSpeakingId, () => null);
  const playing = speakingId === id;

  // Do not keep reading after the control has left the screen.
  useEffect(
    () => () => {
      if (getSpeakingId() === id) stopSpeaking();
    },
    [id]
  );

  const name = playing ? `Stop reading ${label}` : `${caption === "Listen" ? "Read" : `${caption}: read`} ${label} aloud`;

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      onClick={() => (playing ? stopSpeaking() : void speak(id, text, { serverVoice: tts, rate, lang: speechLang(language) }))}
      disabled={!text.trim()}
      aria-pressed={playing}
      aria-label={name}
      title={name}
      className={cn("h-11 sm:h-11 lg:h-8 gap-1.5 text-muted-foreground hover:text-foreground", playing && "text-primary", className)}
    >
      {playing ? <VolumeX className="size-4" aria-hidden /> : <Volume2 className="size-4" aria-hidden />}
      <span className="text-xs">{playing ? "Stop" : caption}</span>
    </Button>
  );
}
