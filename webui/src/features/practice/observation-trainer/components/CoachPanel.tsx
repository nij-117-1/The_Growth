// src/features/practice/observation-trainer/components/CoachPanel.tsx
/**
 * Coach chat: the learner writes observations in a chat, the coach replies with hints and corrections, and
 * the learner can ask for a scored result from the whole conversation. The panel is keyed by session, so a
 * new image starts a clean chat.
 */
"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Loader2, Send, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { cn } from "@/lib/utils";
import { unwrapAction } from "@/lib/action-result";
import { coachReplyAction } from "../actions/coach";
import { observationsFrom, QUICK_ASKS, recentHistory } from "../lib/training";
import type { CoachGroundTruth, CoachMessage } from "../types";

/** How long the "clear chat" confirm stays armed before it resets, matching the draft controls. */
const CONFIRM_WINDOW_MS = 4000;

const OPENING_MESSAGE: CoachMessage = {
  role: "coach",
  text: "I have studied the image. Tell me what you notice, starting with the overall scene and then moving to the details. I will give you hints as we go.",
};

export interface CoachSession {
  id: string;
  imageSrc: string;
  groundTruth: CoachGroundTruth;
  scenario: string;
  focus: string;
  context: string;
}

interface CoachPanelProps {
  session: CoachSession;
  /** Runs the scored evaluation on the learner's messages joined into one observation text. */
  onScore: (observations: string) => void;
  scoring: boolean;
  /** Ends this chat. The image stays selected so a new chat can start. The panel asks for a second tap first. */
  onClear: () => void;
}

function messageOf(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

export function CoachPanel({ session, onScore, scoring, onClear }: CoachPanelProps) {
  const [messages, setMessages] = useState<CoachMessage[]>([OPENING_MESSAGE]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const logRef = useRef<HTMLOListElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const learnerMessages = observationsFrom(messages);
  const busy = sending || scoring;

  useEffect(() => {
    if (!confirmClear) return;
    const timer = setTimeout(() => setConfirmClear(false), CONFIRM_WINDOW_MS);
    return () => clearTimeout(timer);
  }, [confirmClear]);

  // Keep the newest message in view inside the log, so a reply is not hidden below the fold.
  useEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [messages]);

  /** Sends the typed note, or a ready-made ask (which leaves the typed note alone). */
  const send = async (ask?: string) => {
    const text = ask ?? draft.trim();
    if (!text || busy) return;
    const history = messages;
    setMessages([...history, { role: "user", text }]);
    if (!ask) setDraft("");
    setSending(true);
    setError(null);
    try {
      const { reply } = unwrapAction(
        await coachReplyAction({
          training_scenario: session.scenario,
          training_focus: session.focus || undefined,
          context_category: session.context || undefined,
          ground_truth: session.groundTruth,
          history: recentHistory(history),
          user_message: text,
        }),
      );
      setMessages((current) => [...current, { role: "coach", text: reply }]);
    } catch (err) {
      // Keep the learner's text so they can edit or resend it.
      setMessages(history);
      if (!ask) setDraft(text);
      setError(messageOf(err, "The coach could not reply. Try again."));
    } finally {
      setSending(false);
      // The Send button was disabled under the focus, which drops it to the page. On desktop, put the cursor back in the field.
      const focusLost = !document.activeElement || document.activeElement === document.body;
      if (focusLost && window.matchMedia("(min-width: 1024px)").matches) inputRef.current?.focus();
    }
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      void send();
    }
  };

  const scoreChat = () => {
    const observations = learnerMessages.join("\n");
    if (observations) onScore(observations);
  };

  return (
    <section aria-label="Coach chat" className="space-y-3">
      <p className="text-sm font-medium">
        Coaching: {session.scenario}
        {session.focus ? <span className="font-normal text-muted-foreground"> · Focus: {session.focus}</span> : null}
      </p>

      <ol ref={logRef} role="log" aria-live="polite" aria-label="Conversation" className="max-h-[60dvh] space-y-3 overflow-y-auto pr-1 max-lg:portrait:max-h-[40dvh]">
        {messages.map((message, index) => (
          <li key={index} className={cn("flex", message.role === "user" ? "justify-end" : "justify-start")}>
            <div
              className={cn(
                "max-w-[90%] rounded-2xl px-3 py-2 text-sm sm:max-w-[80%]",
                message.role === "user"
                  ? "whitespace-pre-wrap bg-primary text-primary-foreground"
                  : "border border-border bg-muted/40"
              )}
            >
              <span className="sr-only">{message.role === "user" ? "You: " : "Coach: "}</span>
              {message.role === "user" ? message.text : <MarkdownContent content={message.text} layout="prose" size="compact" />}
            </div>
          </li>
        ))}
      </ol>

      {sending ? (
        <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden />
          Coach is reading your message…
        </p>
      ) : null}

      {error ? (
        <p role="alert" className="text-sm text-destructive sm:text-xs">
          {error}
        </p>
      ) : null}

      <div role="group" aria-label="Ask the coach" className="flex flex-wrap gap-2">
        {QUICK_ASKS.map((ask, index) => (
          <Button
            key={ask.label}
            type="button"
            variant="outline"
            className="min-h-11 flex-1 sm:min-h-8 sm:flex-none"
            // "Show what I missed" waits for one real observation, so the learner looks first.
            disabled={busy || (index === 1 && learnerMessages.length === 0)}
            onClick={() => void send(ask.text)}
          >
            {ask.label}
          </Button>
        ))}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="coach_message" className="text-sm font-medium">
          Your observation
        </Label>
        <Textarea
          id="coach_message"
          ref={inputRef}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={onKeyDown}
          rows={3}
          maxLength={5000}
          // Stays editable while the coach replies (send() ignores input while busy), so focus is not lost mid-send.
          disabled={scoring}
          placeholder="Describe what you see. Send it, then keep refining after the coach's hints."
          className="min-h-24"
        />
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">Ctrl or ⌘ + Enter to send.</p>
          <Button
            type="button"
            onClick={() => void send()}
            disabled={busy || draft.trim().length === 0}
            className="min-h-11 gap-2 sm:min-h-9"
          >
            <Send className="h-4 w-4" aria-hidden />
            Send to coach
          </Button>
        </div>
      </div>

      {learnerMessages.length === 0 ? (
        <p className="text-sm text-muted-foreground sm:text-xs">
          Send at least one observation to the coach. Then you can score the chat.
        </p>
      ) : null}
      <div className="flex flex-col gap-2 border-t border-border pt-3 sm:flex-row sm:items-center sm:justify-between">
        <Button
          type="button"
          variant="outline"
          onClick={scoreChat}
          disabled={busy || learnerMessages.length === 0}
          className="min-h-11 gap-2 sm:min-h-9"
        >
          {scoring ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
          {scoring ? "Scoring…" : "Score my observations"}
        </Button>
        <Button
          type="button"
          variant="ghost"
          onClick={() => {
            if (confirmClear) {
              setConfirmClear(false);
              onClear();
            } else {
              setConfirmClear(true);
            }
          }}
          onBlur={() => setConfirmClear(false)}
          disabled={busy}
          className="min-h-11 gap-2 text-muted-foreground sm:min-h-9"
        >
          <Trash2 className="h-4 w-4" aria-hidden />
          {confirmClear ? "Tap again to end and delete this chat" : "End chat"}
        </Button>
      </div>
    </section>
  );
}
