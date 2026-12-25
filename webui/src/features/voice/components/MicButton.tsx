// src/features/voice/components/MicButton.tsx
/**
 * Mic control for a text field. Press to speak, press again to stop; the words are typed into the
 * field. When transcription is not set up, a tap explains how to set it up.
 */
"use client";

import { Loader2, Mic, Square } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useVoiceStatus } from "../context/voice-context";
import { useVoiceInput } from "../hooks/use-voice-input";

interface Props {
  onText: (text: string) => void;
  /** Accessible name for the field, for example "Your answer". */
  fieldLabel?: string;
  className?: string;
}

export function MicButton({ onText, fieldLabel, className }: Props) {
  const { transcription } = useVoiceStatus();
  const { state, toggle } = useVoiceInput({
    onText,
    onError: (message) => toast.error(message),
  });

  const label = fieldLabel ? `Speak into ${fieldLabel}` : "Speak";
  const recording = state === "recording";
  const busy = state === "transcribing";
  const hint = transcription ? label : "Voice input needs transcription set up in AI Settings.";

  return (
    <Button
      type="button"
      variant={recording ? "destructive" : "ghost"}
      size="icon-sm"
      onClick={transcription ? toggle : () => toast.info(hint)}
      disabled={busy}
      aria-pressed={recording}
      aria-label={recording ? "Stop recording" : hint}
      title={recording ? "Stop recording" : hint}
      className={cn("size-11 shrink-0 text-muted-foreground md:size-8 hover:text-foreground", !transcription && "opacity-50", recording && "text-destructive-foreground", className)}
    >
      {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : recording ? <Square className="size-3.5 fill-current" aria-hidden /> : <Mic className="size-4" aria-hidden />}
      {recording && <span className="sr-only">Recording</span>}
    </Button>
  );
}
