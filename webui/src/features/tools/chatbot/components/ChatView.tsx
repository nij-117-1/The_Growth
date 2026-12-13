"use client";

// src/features/tools/chatbot/components/ChatView.tsx
/** Chat screen: persona and chat list on the side, the conversation and composer in the middle. */
import { useState } from "react";
import { Mic, MicOff, Plus, RotateCcw, Send, Trash2 } from "lucide-react";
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
  const voice = useSpeechInput((text) => setDraft((prev) => appendTranscript(prev, text)));
  const lastAssistant = [...messages].reverse().find((m) => m.role === "assistant");

  if (personas.length === 0) {
    return <p className="text-sm text-muted-foreground">No persona is available yet. Create one in the Personas tab.</p>;
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
      <Card className="h-fit">
        <CardHeader className="space-y-3">
          <CardTitle className="text-base">Persona</CardTitle>
          <Select value={activePersona?.id ?? ""} onValueChange={chat.selectPersona} disabled={sending}>
            <SelectTrigger className="w-full" aria-label="Choose persona">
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
          <Button variant="outline" className="w-full" onClick={chat.startNewChat} disabled={sending} aria-label="New chat">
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
                className={`flex items-center gap-1 rounded-md px-2 py-1.5 ${thread.id === activeThreadId ? "bg-muted" : "hover:bg-muted/60"}`}
              >
                <button type="button" className="min-w-0 flex-1 text-left" onClick={() => chat.openThread(thread.id)} disabled={sending}>
                  <span className="block truncate text-sm">{thread.title}</span>
                  <span className="block text-xs text-muted-foreground">{formatUpdated(thread.updatedAt)}</span>
                </button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Delete chat ${thread.title}`}
                  onClick={() => chat.removeThread(thread.id)}
                  disabled={sending}
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <Card className="flex min-h-[560px] flex-col">
        <CardHeader className="border-b">
          <CardTitle className="flex items-center gap-2 text-base">
            <span aria-hidden>{activePersona?.avatar}</span>
            {activePersona?.name ?? "Chatbot"}
          </CardTitle>
          {activePersona?.description && <p className="text-sm text-muted-foreground">{activePersona.description}</p>}
        </CardHeader>

        <CardContent className="flex flex-1 flex-col gap-4 py-4">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="flex-1 space-y-4 overflow-y-auto" aria-label="Conversation">
            {messages.length === 0 && (
              <div className="space-y-3 py-6 text-center">
                <p className="text-sm text-muted-foreground">Try a prompt to start.</p>
                <div className="flex flex-wrap justify-center gap-2">
                  {(activePersona?.starters ?? []).map((starter) => (
                    <Button key={starter} variant="outline" size="sm" onClick={() => setDraft(starter)}>
                      {starter}
                    </Button>
                  ))}
                </div>
              </div>
            )}
            {messages.map((message) => (
              <MessageBubble key={message.id} message={message} avatar={activePersona?.avatar ?? "🤖"} />
            ))}
            {sending && <p className="text-sm text-muted-foreground">Working…</p>}
          </div>

          <div className="space-y-2">
            <div className={`flex items-end gap-2 rounded-md border p-2 ${composerFocus ? "ring-2 ring-ring/50" : ""}`}>
              <Textarea
                aria-label="Message"
                placeholder="Type a message"
                rows={2}
                className="min-h-10 resize-none border-0 shadow-none focus-visible:ring-0"
                value={draft}
                disabled={sending}
                onFocus={() => setComposerFocus(true)}
                onBlur={() => setComposerFocus(false)}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    void chat.send();
                  }
                }}
              />
              {voice.supported && (
                <Button
                  variant={voice.listening ? "destructive" : "outline"}
                  size="icon"
                  aria-label={voice.listening ? "Stop voice input" : "Start voice input"}
                  onClick={voice.listening ? voice.stop : voice.start}
                  disabled={sending}
                >
                  {voice.listening ? <MicOff className="size-4" /> : <Mic className="size-4" />}
                </Button>
              )}
              <Button onClick={() => void chat.send()} disabled={sending || !draft.trim()} aria-label="Send message">
                <Send className="size-4" />
              </Button>
            </div>
            {voice.error && <p className="text-xs text-destructive">{voice.error}</p>}
            <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
              <span>Enter to send. Shift+Enter for a new line.</span>
              {activeThreadId && (
                <Button variant="ghost" size="sm" onClick={chat.regenerate} disabled={sending || !lastAssistant}>
                  <RotateCcw className="size-3.5" /> Regenerate
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
