// src/features/learning/arxiv/components/chat/PaperChatPanel.tsx
/**
 * Chat about one paper. Shows the saved conversation, sends new questions, and can clear the chat.
 */
"use client";

import { useEffect, useState, useTransition } from "react";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { Button } from "@/components/ui/button";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import { askPaperAction, clearPaperChatAction } from "../../actions/arxiv";
import type { PaperChat } from "../../types";

interface PaperChatPanelProps {
  paperRef: string;
  paperTitle: string;
  initialChat: PaperChat | null;
}

const STARTERS = [
  "Explain the main idea in simple words",
  "What problem does it solve, and why does it matter?",
  "What are the limitations?",
  "What should I know before reading it?",
];

export function PaperChatPanel({ paperRef, paperTitle, initialChat }: PaperChatPanelProps) {
  const [chat, setChat] = useState<PaperChat | null>(initialChat);
  const [question, setQuestion] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const messages = chat?.messages ?? [];

  const [confirmingClear, setConfirmingClear] = useState(false);

  useEffect(() => {
    if (!confirmingClear) return;
    const timer = setTimeout(() => setConfirmingClear(false), 4000);
    return () => clearTimeout(timer);
  }, [confirmingClear]);

  const send = (value: string = question) => {
    const text = value.trim();
    if (!text || isPending) return;
    setQuestion(text);
    startTransition(async () => {
      try {
        setError(null);
        const outcome = await askPaperAction(paperRef, { question: text });
        if (!outcome.ok) {
          setError(outcome.error);
          return;
        }
        setChat(outcome.data);
        setQuestion("");
      } catch {
        setError("The question could not be sent. Your text is kept, so you can try again.");
      }
    });
  };

  const clear = () => {
    if (!confirmingClear) {
      setConfirmingClear(true);
      return;
    }
    setConfirmingClear(false);
    startTransition(async () => {
      try {
        setError(null);
        const outcome = await clearPaperChatAction(paperRef);
        if (outcome.ok) setChat(null);
        else setError(outcome.error);
      } catch {
        setError("The chat could not be cleared.");
      }
    });
  };

  const transcript = () =>
    `# ${paperTitle}\n\nhttps://arxiv.org/abs/${paperRef}\n\n${messages
      .map((m) => (m.role === "user" ? `## ${m.content}` : m.content))
      .join("\n\n")}\n`;

  return (
    <div className="space-y-4">
      <p className="text-xs text-muted-foreground">
        AI answers from this paper&apos;s text. Your question, parts of the paper and recent chat go to the AI model for your account. Check important claims in the paper.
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
                <MarkdownContent content={message.content} listen={false} />
              ) : (
                <p>{message.content}</p>
              )}
            </li>
          ))}
        </ol>
      )}

      {messages.length === 0 && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Starter questions">
          {STARTERS.map((starter) => (
            <Button key={starter} type="button" variant="outline" size="sm" className="h-auto min-h-11 whitespace-normal text-left lg:min-h-8" disabled={isPending} onClick={() => send(starter)}>
              {starter}
            </Button>
          ))}
        </div>
      )}

      {messages.length > 0 && <ResultActions getText={transcript} filename={`notes-${paperRef}`} />}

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
          onKeyDown={(event) => {
            if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
              event.preventDefault();
              send();
            }
          }}
          rows={3}
          maxLength={2000}
          disabled={isPending}
          placeholder="e.g. What dataset did they train on, and how was it split?"
          className="w-full rounded-md border border-border bg-background p-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
        />
        {isPending && (
          <p role="status" className="text-sm text-muted-foreground">
            Working on it. This can take a moment.
          </p>
        )}
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <Button type="submit" disabled={isPending || question.trim().length === 0}>
            {isPending ? "Working…" : "Ask"}
          </Button>
          {messages.length > 0 && (
            <Button type="button" variant="outline" disabled={isPending} onClick={clear}>
              {confirmingClear ? "Tap again to clear this chat" : "Clear chat"}
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
