// src/features/learning/arxiv/components/chat/PaperChatPanel.tsx
/**
 * Chat about one paper. Shows the saved conversation, sends new questions, and can clear the chat.
 */
"use client";

import { useEffect, useRef, useState, useTransition } from "react";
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

  // Phones: the log scrolls on its own, so bring the latest question to the top. No effect on
  // desktop, where this element does not scroll.
  const logRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const log = logRef.current;
    if (!log) return;
    const show = () => {
      const questions = log.querySelectorAll<HTMLElement>('[data-role="user"]');
      const last = questions[questions.length - 1];
      if (last) log.scrollTop = last.offsetTop;
    };
    show();
    // The chat is hidden until picked, so position it again when it gets a size.
    let wasHidden = log.clientHeight === 0;
    const observer = new ResizeObserver(() => {
      if (wasHidden && log.clientHeight > 0) show();
      wasHidden = log.clientHeight === 0;
    });
    observer.observe(log);
    return () => observer.disconnect();
  }, [messages.length]);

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
    <div className="space-y-4 max-md:flex max-md:min-h-0 max-md:flex-1 max-md:flex-col max-md:space-y-0">
      <div ref={logRef} className="space-y-4 max-md:relative max-md:min-h-0 max-md:flex-1 max-md:overflow-y-auto max-md:px-4 max-md:pb-3">
      <p className="text-xs text-muted-foreground">
        AI answers from this paper&apos;s text. Your question, parts of the paper and recent chat go to the AI model for your account. Check important claims in the paper.
      </p>

      {messages.length > 0 && (
        <ol className="space-y-3" aria-label="Chat with this paper">
          {messages.map((message, index) => (
            <li
              key={index}
              data-role={message.role}
              className={`rounded-md border p-3 text-sm break-words ${message.role === "user" ? "border-border bg-muted/40" : "border-border bg-card"}`}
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
            <Button key={starter} type="button" variant="outline" size="sm" className="h-auto min-h-11 whitespace-normal text-left max-md:w-full max-md:justify-start max-md:py-2 lg:min-h-8" disabled={isPending} onClick={() => send(starter)}>
              {starter}
            </Button>
          ))}
        </div>
      )}

      {messages.length > 0 && (
        <div className="max-md:flex max-md:flex-wrap max-md:items-center max-md:justify-between max-md:gap-2">
          <ResultActions getText={transcript} filename={`notes-${paperRef}`} />
          <Button type="button" variant="ghost" className="h-11 sm:h-11 text-destructive hover:text-destructive md:hidden" disabled={isPending} onClick={clear}>
            {confirmingClear ? "Tap again to clear this chat" : "Clear chat"}
          </Button>
        </div>
      )}
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          send();
        }}
        className="space-y-2 max-md:grid max-md:grid-cols-[minmax(0,1fr)_auto] max-md:items-end max-md:gap-2 max-md:space-y-0 max-md:border-t max-md:border-border max-md:bg-card max-md:px-3 max-md:pt-3 max-md:pb-[max(0.75rem,env(safe-area-inset-bottom))]"
      >
        <label htmlFor="paper-question" className="text-sm font-medium max-md:sr-only">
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
          className="w-full rounded-md border border-border bg-background p-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 max-md:max-h-32 max-md:min-h-11 max-md:resize-none max-md:text-base max-md:field-sizing-content"
        />
        {isPending && (
          <p role="status" className="text-sm text-muted-foreground max-md:order-first max-md:col-span-2">
            Working on it. This can take a moment.
          </p>
        )}
        {error && (
          <p role="alert" className="text-sm text-destructive max-md:order-first max-md:col-span-2">
            {error}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <Button type="submit" className="max-md:h-11 max-md:px-4" disabled={isPending || question.trim().length === 0}>
            {isPending ? "Working…" : "Ask"}
          </Button>
          {messages.length > 0 && (
            <Button type="button" variant="outline" className="max-md:hidden" disabled={isPending} onClick={clear}>
              {confirmingClear ? "Tap again to clear this chat" : "Clear chat"}
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
