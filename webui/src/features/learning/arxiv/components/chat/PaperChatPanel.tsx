// src/features/learning/arxiv/components/chat/PaperChatPanel.tsx
/**
 * Chat about one paper. Shows the saved conversation, sends new questions, and can clear the chat.
 */
"use client";

import { useState, useTransition } from "react";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { Button } from "@/components/ui/button";
import { askPaperAction, clearPaperChatAction } from "../../actions/arxiv";
import type { PaperChat } from "../../types";

interface PaperChatPanelProps {
  paperRef: string;
  paperTitle: string;
  initialChat: PaperChat | null;
}

export function PaperChatPanel({ paperRef, initialChat }: PaperChatPanelProps) {
  const [chat, setChat] = useState<PaperChat | null>(initialChat);
  const [question, setQuestion] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const messages = chat?.messages ?? [];

  const send = () => {
    const text = question.trim();
    if (!text || isPending) return;
    startTransition(async () => {
      try {
        setError(null);
        setChat(await askPaperAction(paperRef, { question: text }));
        setQuestion("");
      } catch (err) {
        setError(err instanceof Error ? err.message : "The question could not be answered.");
      }
    });
  };

  const clear = () => {
    startTransition(async () => {
      try {
        setError(null);
        await clearPaperChatAction(paperRef);
        setChat(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "The chat could not be cleared.");
      }
    });
  };

  return (
    <div className="space-y-4">
      <p className="text-xs text-muted-foreground">
        The answers come from this paper&apos;s full text. The model is told to say when the paper does not cover a question. Check important claims in the paper.
      </p>

      {messages.length > 0 && (
        <ol className="space-y-3" aria-label="Chat with this paper">
          {messages.map((message, index) => (
            <li
              key={index}
              className={`rounded-md border p-3 text-sm ${message.role === "user" ? "border-border bg-muted/40" : "border-border bg-card"}`}
            >
              <p className="mb-1 text-xs font-medium text-muted-foreground">{message.role === "user" ? "You" : "Assistant"}</p>
              {message.role === "assistant" ? (
                <MarkdownContent content={message.content} layout="cards" listen={false} />
              ) : (
                <p>{message.content}</p>
              )}
            </li>
          ))}
        </ol>
      )}

      <form
        onSubmit={(event) => {
          event.preventDefault();
          send();
        }}
        className="space-y-2"
      >
        <label htmlFor="paper-question" className="text-sm font-medium">
          Your question
        </label>
        <textarea
          id="paper-question"
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          rows={3}
          maxLength={2000}
          disabled={isPending}
          placeholder="e.g. What dataset did they train on, and how was it split?"
          className="w-full rounded-md border border-border bg-background p-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
        />
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <Button type="submit" disabled={isPending || question.trim().length === 0}>
            {isPending ? "Reading the paper…" : "Ask"}
          </Button>
          {messages.length > 0 && (
            <Button type="button" variant="outline" disabled={isPending} onClick={clear}>
              Clear chat
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
