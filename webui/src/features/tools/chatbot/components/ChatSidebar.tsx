"use client";

// src/features/tools/chatbot/components/ChatSidebar.tsx
/** Persona picker and that persona's saved chats. */
import { useEffect, useState } from "react";
import { Plus, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { ChatbotController } from "../hooks/useChatbot";
import { formatUpdated } from "../lib/thread-model";

interface Props {
  chat: ChatbotController;
  /** Phones only: whether the panel is showing. It is always visible on large screens. */
  open: boolean;
  onClose: () => void;
  onManagePersonas: () => void;
}

export function ChatSidebar({ chat, open, onClose, onManagePersonas }: Props) {
  const { personas, activePersona, personaThreads, activeThreadId, sending } = chat;
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    if (!confirmDeleteId) return;
    const timer = setTimeout(() => setConfirmDeleteId(null), 4000);
    return () => clearTimeout(timer);
  }, [confirmDeleteId]);

  return (
    <Card className={cn("min-w-0 gap-3 p-3 lg:flex lg:h-[calc(100dvh-13rem-var(--chat-bar,0px))] lg:min-h-[26rem]", !open && "hidden")}>
      <div className="flex gap-2">
        <Select
          value={activePersona?.id ?? ""}
          onValueChange={(id) => {
            chat.selectPersona(id);
            onClose();
          }}
          disabled={sending}
        >
          <SelectTrigger className="h-11 w-full min-w-0 sm:h-11 data-[size=default]:h-11 lg:data-[size=default]:h-9" aria-label="Choose persona">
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
        <Button type="button" variant="ghost" size="icon" className="size-11 shrink-0 lg:hidden" aria-label="Back to chat" onClick={onClose}>
          <X className="size-4" />
        </Button>
      </div>
      <Button
        variant="outline"
        className="h-11 w-full shrink-0 sm:h-11 lg:h-9"
        onClick={() => {
          chat.startNewChat();
          onClose();
        }}
        disabled={sending}
      >
        <Plus className="size-4" /> New chat
      </Button>
      <h2 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Saved chats</h2>
      {personaThreads.length === 0 && (
        <p className="text-sm text-muted-foreground">None yet. Your first message starts one.</p>
      )}
      <ul className="min-h-0 flex-1 space-y-1 overflow-y-auto">
        {personaThreads.map((thread) => {
          const confirming = confirmDeleteId === thread.id;
          return (
            <li key={thread.id} className={cn("flex items-center gap-1 rounded-md px-1", thread.id === activeThreadId ? "bg-muted" : "hover:bg-muted/60")}>
              <button
                type="button"
                className="min-h-11 min-w-0 flex-1 rounded-sm px-1 py-1.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
                aria-current={thread.id === activeThreadId ? "true" : undefined}
                onClick={() => {
                  void chat.openThread(thread.id);
                  onClose();
                }}
                disabled={sending}
              >
                <span className="block truncate text-sm">{thread.title}</span>
                <span className="block text-xs text-muted-foreground">{formatUpdated(thread.updatedAt)}</span>
              </button>
              <Button
                variant={confirming ? "destructive" : "ghost"}
                size={confirming ? "default" : "icon"}
                className={confirming ? "h-11 sm:h-11 lg:h-8" : "size-11 sm:size-11 lg:size-8"}
                aria-label={confirming ? `Confirm deleting chat ${thread.title}` : `Delete chat ${thread.title}`}
                onClick={() => {
                  if (!confirming) return setConfirmDeleteId(thread.id);
                  setConfirmDeleteId(null);
                  void chat.removeThread(thread.id);
                }}
                disabled={sending}
              >
                <Trash2 className="size-3.5" />
                {confirming && "Delete?"}
              </Button>
            </li>
          );
        })}
      </ul>
      <Button variant="ghost" className="h-11 shrink-0 sm:h-11 lg:h-8" onClick={onManagePersonas}>
        Manage personas
      </Button>
    </Card>
  );
}
