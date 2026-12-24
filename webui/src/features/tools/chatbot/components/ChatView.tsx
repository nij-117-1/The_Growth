"use client";

// src/features/tools/chatbot/components/ChatView.tsx
/** Chat screen: persona and chat list on the side, the conversation and composer in the middle. */
import { useEffect, useRef, useState } from "react";
import { History, Plus } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { ChatbotController } from "../hooks/useChatbot";
import { ChatSidebar } from "./ChatSidebar";
import { Composer } from "./Composer";
import { MessageBubble } from "./MessageBubble";

export function ChatView({ chat, onManagePersonas }: { chat: ChatbotController; onManagePersonas: () => void }) {
  const { activePersona, activeThreadId, messages, sending, regenerating, opening, error } = chat;
  // Phones: the persona and chat list replace the conversation while open.
  const [panelOpen, setPanelOpen] = useState(false);
  const logRef = useRef<HTMLDivElement>(null);
  const composerRef = useRef<HTMLTextAreaElement>(null);
  const avatar = activePersona?.avatar ?? "🤖";
  const name = activePersona?.name ?? "The persona";
  // While a reply is being rewritten, the old one is hidden so the two are not confused.
  const shown = regenerating && messages[messages.length - 1]?.role === "assistant" ? messages.slice(0, -1) : messages;
  const last = shown[shown.length - 1];

  // Scroll only the conversation, never the page. A new reply is shown from its first line.
  useEffect(() => {
    const log = logRef.current;
    if (!log) return;
    const reply = messages[messages.length - 1]?.role === "assistant" && !sending ? log.querySelector("[data-last]") : null;
    log.scrollTop = reply
      ? log.scrollTop + reply.getBoundingClientRect().top - log.getBoundingClientRect().top - 8
      : log.scrollHeight;
  }, [messages, sending, panelOpen]);

  return (
    <div className="grid gap-4 lg:grid-cols-[260px_minmax(0,1fr)]">
      <ChatSidebar chat={chat} open={panelOpen} onClose={() => setPanelOpen(false)} onManagePersonas={onManagePersonas} />

      <Card
        className={cn(
          "h-[calc(100dvh-11.25rem-var(--chat-bar,0px))] min-h-[18rem] min-w-0 gap-0 py-0 max-sm:-mx-3 sm:h-[calc(100dvh-16rem-var(--chat-bar,0px))] lg:h-[calc(100dvh-13rem-var(--chat-bar,0px))] lg:min-h-[26rem]",
          // Short screens (landscape): after a little page scroll the conversation fills the window.
          "max-lg:[@media(max-height:500px)]:h-[calc(100dvh-5rem)]!",
          panelOpen && "hidden lg:flex",
        )}
      >
        <div className="flex items-center gap-2 border-b px-3 py-2 sm:px-4">
          <span className="text-xl" aria-hidden>{avatar}</span>
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-sm font-semibold">{name}</h2>
            {activePersona?.description && <p className="truncate text-xs text-muted-foreground">{activePersona.description}</p>}
          </div>
          <Button type="button" variant="outline" size="icon" className="size-11 lg:hidden" aria-label="Personas and saved chats" onClick={() => setPanelOpen(true)}>
            <History className="size-4" />
          </Button>
          <Button type="button" variant="outline" size="icon" className="size-11 lg:hidden" aria-label="New chat" onClick={chat.startNewChat} disabled={sending}>
            <Plus className="size-4" />
          </Button>
        </div>

        <div ref={logRef} className="min-h-0 flex-1 space-y-4 overflow-y-auto px-3 py-4 sm:px-4" role="log" aria-label="Conversation" tabIndex={0}>
          {opening && <p role="status" className="text-sm text-muted-foreground">Opening chat…</p>}
          {!opening && shown.length === 0 && !sending && (
            <div className="flex min-h-full flex-col items-center justify-center gap-3 text-center">
              <p className="text-sm font-medium">Ask {name} anything</p>
              <p className="max-w-md text-sm text-muted-foreground">
                {activePersona?.starters.length
                  ? "Pick a starter and edit it, or type your own."
                  : "For example: “Explain compound interest with one worked example.”"}
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {(activePersona?.starters ?? []).map((starter) => (
                  <Button
                    key={starter}
                    variant="outline"
                    className="h-auto min-h-11 max-w-full whitespace-normal py-2 text-left lg:min-h-8"
                    onClick={() => {
                      chat.setDraft(starter);
                      composerRef.current?.focus();
                    }}
                  >
                    {starter}
                  </Button>
                ))}
              </div>
              <Button variant="link" className="h-11 sm:h-11 lg:h-8" onClick={onManagePersonas}>
                Make your own persona
              </Button>
            </div>
          )}
          {shown.map((message, index) => (
            <MessageBubble
              key={message.id}
              message={message}
              avatar={avatar}
              isLast={index === shown.length - 1}
              busy={sending}
              onRegenerate={activeThreadId ? chat.regenerate : undefined}
            />
          ))}
          {sending && (
            <div role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
              <span className="flex gap-1" aria-hidden>
                {[0, 150, 300].map((delay) => (
                  <span key={delay} className="size-1.5 animate-bounce rounded-full bg-muted-foreground motion-reduce:animate-none" style={{ animationDelay: `${delay}ms` }} />
                ))}
              </span>
              {name} is writing a reply…
            </div>
          )}
          {!sending && !opening && activeThreadId && last?.role === "user" && (
            <div className="flex flex-wrap items-center justify-end gap-2 text-sm text-muted-foreground">
              No reply yet.
              <Button variant="outline" className="h-11 sm:h-11 lg:h-8" onClick={chat.regenerate}>Get reply</Button>
            </div>
          )}
        </div>

        <div className="space-y-2 border-t px-3 py-3 sm:px-4">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          <Composer chat={chat} inputRef={composerRef} />
        </div>
      </Card>
    </div>
  );
}
