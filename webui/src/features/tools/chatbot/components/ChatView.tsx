"use client";

// src/features/tools/chatbot/components/ChatView.tsx
/** Chat screen: persona and chat list on the side, the conversation and composer in the middle. */
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";
import { ChevronDown, Mic, MicOff, Plus, RotateCcw, Send, Trash2 } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useSpeechInput } from "@/features/tools/speech-input/hooks/useSpeechInput";
import { formatUpdated } from "../lib/thread-model";
import { appendTranscript } from "../lib/voice-text";
import type { ChatbotController } from "../hooks/useChatbot";
import { MessageBubble } from "./MessageBubble";

export function ChatView({ chat }: { chat: ChatbotController }) {
  const { personas, activePersona, personaThreads, activeThreadId, messages, draft, setDraft, sending, error } = chat;
  const [composerFocus, setComposerFocus] = useState(false);
  // Touch screens: Enter must add a new line, because the on-screen keyboard has no Shift+Enter.
  const finePointer = useSyncExternalStore(
    (notify) => {
      const query = window.matchMedia("(pointer: fine)");
      query.addEventListener("change", notify);
      return () => query.removeEventListener("change", notify);
    },
    () => window.matchMedia("(pointer: fine)").matches,
    () => false,
  );
  // Phones: persona + chat list live behind a toggle so the conversation gets the screen.
  const [panelOpen, setPanelOpen] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    if (!confirmDeleteId) return;
    const timer = setTimeout(() => setConfirmDeleteId(null), 4000);
    return () => clearTimeout(timer);
  }, [confirmDeleteId]);
  const composerRef = useRef<HTMLTextAreaElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const wasSending = useRef(false);
  // Keep the newest message in view. Skipped on first render so opening the tab does not jump.
  useEffect(() => {
    if (messages.length === 0 && !sending) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    endRef.current?.scrollIntoView({ block: "nearest", behavior: reduce ? "auto" : "smooth" });
  }, [messages.length, sending]);
  // The textarea and Send button are disabled while a reply is pending, which drops focus.
  // Give it back to the composer when the send finishes, unless the user moved focus elsewhere.
  useEffect(() => {
    if (wasSending.current && !sending) {
      const active = document.activeElement;
      if (!active || active === document.body) composerRef.current?.focus();
    }
    wasSending.current = sending;
  }, [sending]);
  const voice = useSpeechInput((text) => setDraft((prev) => appendTranscript(prev, text)));
  const lastAssistant = [...messages].reverse().find((m) => m.role === "assistant");

  if (personas.length === 0) {
    return (
      <p role={chat.loadFailed ? "alert" : undefined} className="text-sm text-muted-foreground">
        {chat.loadFailed
          ? "Your chatbot data could not be loaded. Reload the page to try again."
          : "No persona is available yet. Create one in the Personas tab."}
      </p>
    );
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
      <Button
        type="button"
        variant="outline"
        className="h-11 justify-between lg:hidden"
        aria-expanded={panelOpen}
        aria-controls="chatbot-side"
        onClick={() => setPanelOpen((open) => !open)}
      >
        <span className="truncate">
          {activePersona?.avatar} {activePersona?.name ?? "Persona"} · {personaThreads.length} chats
        </span>
        <ChevronDown className={cn("size-4 shrink-0 transition-transform motion-reduce:transition-none", panelOpen && "rotate-180")} />
      </Button>
      <Card id="chatbot-side" className={cn("h-fit", !panelOpen && "hidden lg:flex")}>
        <CardHeader className="space-y-3">
          <CardTitle className="text-base">Persona</CardTitle>
          <Select
            value={activePersona?.id ?? ""}
            onValueChange={(id) => {
              chat.selectPersona(id);
              setPanelOpen(false);
            }}
            disabled={sending}
          >
            <SelectTrigger className="h-11 w-full md:h-8 data-[size=default]:h-11 md:data-[size=default]:h-8" aria-label="Choose persona">
              <SelectValue placeholder="Choose a persona" />
            </SelectTrigger>
            <SelectContent>
              {personas.map((persona) => (
                <SelectItem key={persona.id} value={persona.id}>
                  {persona.avatar} {persona.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            variant="outline"
            className="h-11 w-full md:h-8"
            onClick={() => {
              chat.startNewChat();
              setPanelOpen(false);
            }}
            disabled={sending}
            aria-label="New chat"
          >
            <Plus className="size-4" /> New chat
          </Button>
        </CardHeader>
        <CardContent className="space-y-1">
          <p className="pb-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">Chats</p>
          {personaThreads.length === 0 && <p className="text-sm text-muted-foreground">No chats yet.</p>}
          <ul className="max-h-80 space-y-1 overflow-y-auto">
            {personaThreads.map((thread) => (
              <li
                key={thread.id}
                className={`flex min-h-11 items-center gap-1 rounded-md px-2 py-1.5 ${thread.id === activeThreadId ? "bg-muted" : "hover:bg-muted/60"}`}
              >
                <button
                  type="button"
                  className="min-h-11 min-w-0 flex-1 rounded-sm text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  onClick={() => {
                    void chat.openThread(thread.id);
                    setPanelOpen(false);
                  }}
                  disabled={sending}
                >
                  <span className="block truncate text-sm">{thread.title}</span>
                  <span className="block text-xs text-muted-foreground">{formatUpdated(thread.updatedAt)}</span>
                </button>
                <Button
                  variant={confirmDeleteId === thread.id ? "destructive" : "ghost"}
                  size={confirmDeleteId === thread.id ? "default" : "icon"}
                  className={confirmDeleteId === thread.id ? "h-11 md:h-8" : "size-11 md:size-8"}
                  aria-label={confirmDeleteId === thread.id ? `Confirm deleting chat ${thread.title}` : `Delete chat ${thread.title}`}
                  onClick={() => {
                    if (confirmDeleteId === thread.id) {
                      setConfirmDeleteId(null);
                      chat.removeThread(thread.id);
                    } else {
                      setConfirmDeleteId(thread.id);
                    }
                  }}
                  disabled={sending}
                >
                  <Trash2 className="size-3.5" />
                  {confirmDeleteId === thread.id && "Delete?"}
                </Button>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <Card className="flex min-h-[60dvh] flex-col lg:min-h-[560px]">
        <CardHeader className="border-b">
          <CardTitle className="flex items-center gap-2 text-base">
            <span aria-hidden>{activePersona?.avatar}</span>
            <h1 className="text-base font-semibold">Chatbot</h1>
            <span className="font-normal text-muted-foreground">· {activePersona?.name}</span>
          </CardTitle>
          {activePersona?.description && <p className="text-sm text-muted-foreground">{activePersona.description}</p>}
        </CardHeader>

        <CardContent className="flex flex-1 flex-col gap-4 py-4">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="flex-1 space-y-4 lg:max-h-[calc(100dvh-24rem)] lg:overflow-y-auto" role="log" aria-live="polite" aria-label="Conversation">
            {messages.length === 0 && (
              <div className="space-y-3 py-6 text-center">
                <p className="text-sm text-muted-foreground">Try a prompt to start.</p>
                <p className="text-xs text-muted-foreground">
                  Your messages go to the AI model set in Settings &gt; AI, with the last {chat.settings.historyLimit} messages of this chat.
                </p>
                <div className="flex flex-wrap justify-center gap-2">
                  {(activePersona?.starters ?? []).map((starter) => (
                    <Button key={starter} variant="outline" className="h-auto min-h-11 whitespace-normal py-2 text-left sm:min-h-8" onClick={() => setDraft(starter)}>
                      {starter}
                    </Button>
                  ))}
                </div>
              </div>
            )}
            {messages.map((message) => (
              <MessageBubble key={message.id} message={message} avatar={activePersona?.avatar ?? "🤖"} />
            ))}
            {sending && (
              <p role="status" className="text-sm text-muted-foreground">
                {activePersona?.name ?? "The persona"} is writing a reply…
              </p>
            )}
            <div ref={endRef} aria-hidden className="h-px scroll-mb-40 lg:scroll-mb-0" />
          </div>

          <div className="sticky bottom-0 -mx-4 space-y-2 border-t bg-card/95 px-4 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur">
            <div className={`flex items-end gap-2 rounded-md border p-2 ${composerFocus ? "ring-2 ring-ring/50" : ""}`}>
              <Textarea
                ref={composerRef}
                aria-label="Message"
                placeholder="Type a message"
                rows={2}
                className="min-h-11 resize-none border-0 text-base shadow-none focus-visible:ring-0 md:text-sm"
                value={draft}
                disabled={sending}
                onFocus={() => setComposerFocus(true)}
                onBlur={() => setComposerFocus(false)}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey && finePointer) {
                    event.preventDefault();
                    void chat.send();
                  }
                }}
              />
              {voice.supported && (
                <Button
                  variant={voice.listening ? "destructive" : "outline"}
                  size="icon"
                  className="size-11 shrink-0"
                  aria-label={voice.listening ? "Stop voice input" : "Start voice input"}
                  onClick={voice.listening ? voice.stop : voice.start}
                  disabled={sending}
                >
                  {voice.listening ? <MicOff className="size-4" /> : <Mic className="size-4" />}
                </Button>
              )}
              <Button className="size-11 shrink-0" onClick={() => void chat.send()} disabled={sending || !draft.trim()} aria-label="Send message">
                <Send className="size-4" />
              </Button>
            </div>
            {voice.error && <p role="alert" className="text-xs text-destructive">{voice.error}</p>}
            <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
              <span className="min-w-0">
                {finePointer && "Enter sends. Shift+Enter adds a line. "}Messages go to the AI model set in Settings &gt; AI.
              </span>
              {activeThreadId && (
                <Button variant="ghost" className="h-11 shrink-0 sm:h-8" onClick={chat.regenerate} disabled={sending || !lastAssistant}>
                  <RotateCcw className="size-3.5" /> {lastAssistant?.status === "error" ? "Try again" : "Regenerate"}
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
