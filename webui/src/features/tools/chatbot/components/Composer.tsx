"use client";

// src/features/tools/chatbot/components/Composer.tsx
/** Message box with voice input and Send. Stays editable while a reply is pending. */
import { useSyncExternalStore, type RefObject } from "react";
import { Mic, MicOff, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useSpeechInput } from "@/features/tools/speech-input/hooks/useSpeechInput";
import type { ChatbotController } from "../hooks/useChatbot";
import { MESSAGE_CHARS } from "../lib/request";
import { appendTranscript } from "../lib/voice-text";

function subscribePointer(notify: () => void) {
  const query = window.matchMedia("(pointer: fine)");
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
}

export function Composer({ chat, inputRef }: { chat: ChatbotController; inputRef: RefObject<HTMLTextAreaElement | null> }) {
  const { draft, setDraft, sending, opening } = chat;
  // Touch screens: Enter must add a new line, because the on-screen keyboard has no Shift+Enter.
  const finePointer = useSyncExternalStore(subscribePointer, () => window.matchMedia("(pointer: fine)").matches, () => false);
  const voice = useSpeechInput((text) => setDraft((prev) => appendTranscript(prev, text)));
  const length = draft.trim().length;
  const tooLong = length > MESSAGE_CHARS;

  const send = () => {
    void chat.send();
    inputRef.current?.focus();
  };

  return (
    <>
      <div className="flex items-end gap-2 rounded-lg border border-input p-1.5 focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50">
        <Textarea
          ref={inputRef}
          aria-label="Message"
          aria-invalid={tooLong || undefined}
          aria-describedby="chatbot-composer-hint"
          placeholder="Type a message"
          rows={1}
          className="max-h-40 max-lg:[@media(max-height:500px)]:max-h-20 min-h-11 min-w-0 resize-none border-0 py-2.5 shadow-none focus-visible:ring-0 aria-invalid:ring-0 dark:bg-transparent"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            // isComposing: Enter that confirms an IME choice (Japanese, Chinese) must not send.
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing && finePointer) {
              event.preventDefault();
              send();
            }
          }}
        />
        {voice.supported && (
          <Button
            type="button"
            variant={voice.listening ? "destructive" : "ghost"}
            size="icon"
            className="size-11 shrink-0"
            aria-label={voice.listening ? "Stop voice input" : "Start voice input"}
            aria-pressed={voice.listening}
            onClick={voice.listening ? voice.stop : voice.start}
          >
            {voice.listening ? <MicOff className="size-4" /> : <Mic className="size-4" />}
          </Button>
        )}
        <Button type="button" className="size-11 shrink-0 sm:h-11 lg:h-8" onClick={send} disabled={sending || opening || !length || tooLong} aria-label="Send message">
          <Send className="size-4" />
        </Button>
      </div>
      {voice.error && <p role="alert" className="text-xs text-destructive">{voice.error}</p>}
      {tooLong && (
        <p role="alert" className="text-xs text-destructive">
          Too long by {length - MESSAGE_CHARS} characters. The limit is {MESSAGE_CHARS}.
        </p>
      )}
      <p id="chatbot-composer-hint" className="text-xs text-muted-foreground">
        {finePointer && "Enter sends, Shift+Enter adds a line. "}
        Your message and up to {chat.settings.historyLimit} recent ones go to the AI model in Settings &gt; AI.
      </p>
    </>
  );
}
