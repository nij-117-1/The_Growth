/**
 * Try the agent while building it. Sends the current form values, saved or not, to the
 * preview route. Nothing here is stored, and tools and sub-agents do not run.
 */
"use client";

import { errorText } from "../../lib/error-text";
import { useEffect, useRef, useState } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, isToolUIPart } from "ai";
import { ArrowUp, Loader2, RotateCcw, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { VoiceTextarea } from "@/features/voice";

/** What the preview route needs to run the agent as it is in the form right now. */
export interface AgentDraft {
  /** A user's own agent runs on their chat model, so it needs no profile. */
  kind?: "personal";
  /** A personal agent's model name override. */
  model?: string;
  agentId?: string;
  name: string;
  instructions: string;
  profileId: string;
  skills: { name: string; description: string; instructions: string }[];
}

interface TestPanelProps {
  draft: AgentDraft;
  starters: string[];
  /** Names of configured abilities that a test leaves out. */
  skipped: string[];
}

export function TestPanel({ draft, starters, skipped }: TestPanelProps) {
  const [input, setInput] = useState("");
  const [transport] = useState(() => new DefaultChatTransport({ api: "/api/agent-builder/preview" }));
  const { messages, sendMessage, setMessages, regenerate, status, error, stop, clearError } = useChat({ transport });
  const scrollRef = useRef<HTMLDivElement>(null);
  const busy = status === "submitted" || status === "streaming";
  const hasModel = draft.kind === "personal" || Boolean(draft.profileId);
  const ready = Boolean(draft.instructions.trim()) && hasModel;
  const last = messages.at(-1);
  const waiting = busy && !(last?.role === "assistant" && last.parts.some((part) => part.type === "text" && part.text));

  useEffect(() => {
    const el = scrollRef.current;
    if (el && el.scrollHeight - el.scrollTop - el.clientHeight < 160) el.scrollTop = el.scrollHeight;
  }, [messages, status]);

  function send(text: string) {
    if (!text.trim() || busy || !ready) return;
    // The draft is read at send time, so the next reply always uses the latest edits.
    void sendMessage({ text: text.trim() }, { body: draft });
    setInput("");
  }

  function reset() {
    void stop();
    setMessages([]);
    clearError();
  }

  return (
    <section aria-labelledby="test-title" className="flex h-full min-h-0 flex-col rounded-xl border bg-card">
      <header className="flex items-start justify-between gap-2 border-b p-3">
        <div className="min-w-0">
          <h2 id="test-title" className="text-sm font-semibold">Test this draft</h2>
          <p className="text-xs text-muted-foreground">Uses what is in the form now. No need to save.</p>
        </div>
        <Button type="button" variant="ghost" className="h-11 shrink-0 md:h-8" onClick={reset} disabled={messages.length === 0 && !error}>
          <RotateCcw aria-hidden="true" />
          Reset
        </Button>
      </header>

      <div ref={scrollRef} role="region" aria-label="Test conversation" tabIndex={0} className="min-h-0 flex-1 space-y-4 overflow-y-auto p-3">
        {messages.length === 0 && (
          <div className="flex flex-col items-start gap-2 text-sm text-muted-foreground">
            <p>
              {ready
                ? "Send a message to see how your agent answers. Then adjust the instructions and try again."
                : !hasModel
                  ? "Choose a model to start testing."
                  : "Write instructions to start testing."}
            </p>
            {ready &&
              starters.map((starter) => (
                <Button
                  key={starter}
                  type="button"
                  variant="outline"
                  className="h-auto min-h-11 max-w-full whitespace-normal text-left font-normal md:min-h-8"
                  onClick={() => send(starter)}
                >
                  {starter}
                </Button>
              ))}
          </div>
        )}

        {messages.map((message) =>
          message.role === "user" ? (
            <div key={message.id} className="ml-auto w-fit max-w-[90%] whitespace-pre-wrap break-words rounded-2xl bg-muted px-3 py-2 text-sm">
              {message.parts.map((part) => (part.type === "text" ? part.text : "")).join("")}
            </div>
          ) : (
            <div key={message.id} className="space-y-2">
              {message.parts.map((part, index) =>
                part.type === "text" ? (
                  part.text && <MarkdownContent key={index} content={part.text} layout="prose" size="compact" listen={false} />
                ) : isToolUIPart(part) ? (
                  <p key={index} className="text-xs text-muted-foreground">Read a skill</p>
                ) : null,
              )}
            </div>
          ),
        )}

        {waiting && (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            Waiting for the model...
          </p>
        )}

        {error && (
          <div role="alert" className="space-y-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
            <p className="break-words">{errorText(error)}</p>
            <Button type="button" variant="outline" className="h-11 md:h-8" onClick={() => void regenerate({ body: draft })} disabled={!ready}>
              Try again
            </Button>
          </div>
        )}
      </div>

      <span role="status" className="sr-only">
        {busy ? "Generating" : last?.role === "assistant" ? "Answer ready" : ""}
      </span>

      <div className="space-y-2 border-t p-3">
        <div className="flex items-end gap-2">
          <VoiceTextarea
            wrapperClassName="min-w-0 flex-1"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey && window.matchMedia("(pointer: fine)").matches) {
                event.preventDefault();
                send(input);
              }
            }}
            placeholder="Ask your agent something"
            aria-label="Test message"
            rows={1}
            className="max-h-32 min-h-11 resize-none text-base md:text-sm"
          />
          {busy ? (
            <Button type="button" size="icon" className="size-11 shrink-0" onClick={() => void stop()} aria-label="Stop generating">
              <Square className="fill-current" />
            </Button>
          ) : (
            <Button type="button" size="icon" className="size-11 shrink-0" onClick={() => send(input)} disabled={!ready || !input.trim()} aria-label="Send test message">
              <ArrowUp />
            </Button>
          )}
        </div>
        <p className="text-xs text-muted-foreground">
          Replies are AI-generated. Your message and instructions go to the model provider. Test chats are not saved.
          {skipped.length > 0 && ` Not used in tests: ${skipped.join(", ")}. Save and open Chat to try them.`}
        </p>
      </div>
    </section>
  );
}
