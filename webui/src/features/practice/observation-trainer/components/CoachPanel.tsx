// src/features/practice/observation-trainer/components/CoachPanel.tsx
/**
 * Coach chat: the learner writes observations in a chat, the coach replies with hints and corrections, and
 * the learner can ask for a scored result from the whole conversation. The panel is keyed by session, so a
 * new image starts a clean chat.
 */
"use client";

import { useState, type KeyboardEvent } from "react";
import { Loader2, Send, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { cn } from "@/lib/utils";
import { coachReplyAction } from "../actions/coach";
import type { CoachGroundTruth, CoachMessage } from "../types";
import { ImageLightbox } from "./ImageLightbox";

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

  const learnerMessages = messages.filter((message) => message.role === "user");
  const busy = sending || scoring;

  const send = async () => {
    const text = draft.trim();
    if (!text || busy) return;
    const history = messages;
    setMessages([...history, { role: "user", text }]);
    setDraft("");
    setSending(true);
    setError(null);
    try {
      const { reply } = await coachReplyAction({
        training_scenario: session.scenario,
        training_focus: session.focus || undefined,
        context_category: session.context || undefined,
        ground_truth: session.groundTruth,
        history,
        user_message: text,
      });
      setMessages((current) => [...current, { role: "coach", text: reply }]);
    } catch (err) {
      // Keep the learner's text so they can edit or resend it.
      setMessages(history);
      setDraft(text);
      setError(messageOf(err, "The coach could not reply. Your message is kept, so you can send it again."));
    } finally {
      setSending(false);
    }
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      void send();
    }
  };

  const scoreChat = () => {
    const observations = learnerMessages.map((message) => message.text).join("\n");
    if (observations) onScore(observations);
  };

  return (
    <section aria-label="Coach chat" className="space-y-3">
      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1 space-y-1">
          <p className="text-sm font-medium">Coaching: {session.scenario}</p>
          {session.focus ? <p className="text-xs text-muted-foreground">Focus: {session.focus}</p> : null}
        </div>
        <div className="sm:w-44">
          <ImageLightbox src={session.imageSrc} alt="Image being coached" />
        </div>
      </div>

      <ol role="log" aria-live="polite" aria-label="Conversation" className="max-h-[60vh] space-y-3 overflow-y-auto pr-1">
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
              {message.role === "user" ? message.text : <MarkdownContent content={message.text} />}
            </div>
          </li>
        ))}
      </ol>

      {sending ? (
        <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
          Coach is reading your message…
        </p>
      ) : null}

      {error ? (
        <p role="alert" className="text-sm text-destructive sm:text-xs">
          {error}
        </p>
      ) : null}

      <div className="space-y-1.5">
        <Label htmlFor="coach_message" className="text-sm font-medium">
          Your observation
        </Label>
        <Textarea
          id="coach_message"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={onKeyDown}
          rows={3}
          maxLength={5000}
          disabled={busy}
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
          {confirmClear ? "Tap again to clear this chat" : "Clear chat"}
        </Button>
      </div>
    </section>
  );
}
