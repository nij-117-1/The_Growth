// src/features/learning/one-percent/components/CoachChat.tsx
/**
 * The coach conversation. The plan never appears here: when the coach says the learner is
 * ready, a prompt opens the plan box. A message stays visible while the coach replies, and a
 * failed send gives the text back to the composer.
 */
"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Loader2, Send, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { cn } from "@/lib/utils";
import type { CoachMessage } from "../types";

interface CoachChatProps {
  messages: CoachMessage[];
  pendingText: string | null;
  coachBusy: boolean;
  error: string | null;
  suggestsPlan: boolean;
  hasPlan: boolean;
  planBusy: boolean;
  onSend: (text: string) => Promise<boolean>;
  onBuildPlan: () => void;
  onStop: () => void;
}

function Bubble({ message }: { message: CoachMessage }) {
  if (message.role === "note") {
    return <p className="text-center text-xs text-muted-foreground">{message.content}</p>;
  }
  const mine = message.role === "user";
  return (
    <div className={cn("flex", mine ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "max-w-[88%] rounded-2xl px-4 py-2.5 text-sm",
          mine ? "whitespace-pre-wrap bg-primary text-primary-foreground" : "bg-muted",
        )}
      >
        {mine ? message.content : <MarkdownContent content={message.content} listen={false} />}
      </div>
    </div>
  );
}

export function CoachChat({
  messages,
  pendingText,
  coachBusy,
  error,
  suggestsPlan,
  hasPlan,
  planBusy,
  onSend,
  onBuildPlan,
  onStop,
}: CoachChatProps) {
  const [draft, setDraft] = useState("");
  const logRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Scroll only the conversation box, never the page.
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [messages.length, pendingText]);

  async function send() {
    const text = draft.trim();
    if (!text || coachBusy) return;
    setDraft("");
    const sent = await onSend(text);
    // Give the text back only if the learner has not started typing something new.
    if (!sent) setDraft((current) => (current === "" ? text : current));
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void send();
    }
  }

  return (
    <Card className="flex flex-col lg:sticky lg:top-4">
      <CardContent className="flex flex-col gap-4 pt-6 max-md:gap-3 max-md:px-3 max-md:pt-0">
        <div
          ref={logRef}
          tabIndex={0}
          role="log"
          aria-label="Conversation with the coach"
          className="max-h-[55dvh] min-h-40 max-md:max-h-[50dvh] max-md:overscroll-contain space-y-4 overflow-y-auto rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {messages.map((message) => (
            <Bubble key={message.id} message={message} />
          ))}
          {pendingText && (
            <div className="flex justify-end">
              <div className="max-w-[88%] whitespace-pre-wrap rounded-2xl bg-primary/80 px-4 py-2.5 text-sm text-primary-foreground">
                {pendingText}
              </div>
            </div>
          )}
        </div>

        {coachBusy && (
          <div role="status" className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
            Coach is thinking…
            <Button variant="ghost" size="sm" onClick={onStop} className="min-h-11">
              Stop waiting
            </Button>
          </div>
        )}

        {error && (
          <p role="alert" className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
            {error}
          </p>
        )}

        {suggestsPlan && !hasPlan && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/30 bg-primary/5 p-3">
            <p className="text-sm">The coach thinks you are ready for a plan.</p>
            <Button onClick={onBuildPlan} disabled={planBusy} className="min-h-11">
              {planBusy ? <Loader2 className="animate-spin" aria-hidden /> : <Sparkles aria-hidden />}
              {planBusy ? "Building your plan" : "Build my plan"}
            </Button>
          </div>
        )}

        <div className="flex items-end gap-2">
          <Textarea
            aria-label="Message the coach"
            rows={2}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Reply, or ask anything about this field…"
            maxLength={2000}
            className="min-h-11 resize-none max-md:max-h-32"
            enterKeyHint="send"
          />
          <Button
            type="button"
            size="icon-lg"
            onClick={() => void send()}
            disabled={coachBusy || draft.trim().length === 0}
            aria-label="Send message"
            className="min-h-11 min-w-11"
          >
            <Send aria-hidden />
          </Button>
        </div>
        <p className="text-xs text-muted-foreground max-md:hidden">Enter sends. Shift + Enter adds a new line.</p>
      </CardContent>
    </Card>
  );
}
