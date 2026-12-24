"use client";

/**
 * The workspace: the conversation with the simulated environment and one input box. Any text can be
 * sent: an action, a question, a plan, a message, or pasted data. Enter sends; Shift+Enter adds a line.
 */
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Button } from "@/components/ui/button";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { displayOutput } from "../lib/transcript";
import type { SimRun } from "../types";
import { ErrorNote } from "./ErrorNote";
import type { Pending } from "./SimulatorPage";

interface WorkspacePanelProps {
  run: SimRun;
  pending: Pending | null;
  error: string | null;
  /** Whether this view is the selected one below lg, where it can be hidden. */
  shown: boolean;
  onShowTask: () => void;
  /** Resolves true when the message was sent. A failed send keeps the draft so nothing is retyped. */
  onSend: (input: string) => Promise<boolean>;
}

export function TerminalPanel({ run, pending, error, shown, onShowTask, onSend }: WorkspacePanelProps) {
  const [draft, setDraft] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const sending = pending === "send";
  const paused = pending !== null || run.taskDone;
  const examples = run.simulator.exampleInputs;

  useEffect(() => {
    const node = scrollRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [run.transcript.length, sending, shown]);

  async function send() {
    const value = draft.trim();
    if (!value || paused) return;
    const sent = await onSend(value);
    if (sent) {
      setDraft("");
      inputRef.current?.focus();
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    // Enter sends only with a fine pointer (desktop keyboard). On phones Enter adds a line, so plans can be typed; Send submits.
    const hasKeyboard = window.matchMedia("(pointer: fine)").matches;
    if (hasKeyboard && event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void send();
    }
  }

  return (
    <section aria-label="Session workspace" className="flex min-w-0 flex-col rounded-xl border border-border bg-card max-lg:h-[max(18rem,calc(100dvh-var(--navbar-height,4rem)-12rem))]"
    >
      {/* Below lg the task is a separate view, so keep the goal one glance and one tap away. */}
      <button
        type="button"
        onClick={onShowTask}
        className="flex min-h-11 shrink-0 items-center gap-2 rounded-t-xl border-b border-border px-4 text-left text-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none lg:hidden"
      >
        <span className="min-w-0 flex-1 truncate font-medium">{run.task.title}</span>
        <span className="shrink-0 text-xs text-muted-foreground underline underline-offset-2">
          {run.taskDone ? "Next steps" : "Goal and check"}
        </span>
      </button>
      {/* Capped height: a long transcript scrolls inside the panel, so the input stays on screen. */}
      <div
        ref={scrollRef}
        role="log"
        aria-label="Session history"
        tabIndex={0}
        className="max-h-[min(55dvh,560px)] min-h-40 space-y-4 max-lg:max-h-none max-lg:min-h-0 max-lg:flex-1 overflow-y-auto p-4 text-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        {run.transcript.length === 0 && !sending ? (
          <p className="text-muted-foreground">
            You are in. Read the task, then look around before you change anything. Type actions, ask questions, write your plan, or
            paste what you have.
          </p>
        ) : null}
        {run.transcript.map((entry, index) => (
          <div key={`${entry.at}-${index}`} className="space-y-2">
            <YourInput text={entry.input} />
            <div className="min-w-0 space-y-1">
              <p className="sr-only">{run.simulator.name} replied:</p>
              <MarkdownContent content={displayOutput(entry.output)} layout="prose" size="base" listen={false} className="prose-sm text-sm" />
            </div>
          </div>
        ))}
        {sending ? (
          <div className="space-y-2">
            <YourInput text={draft.trim()} />
            <p role="status" className="animate-pulse text-xs text-muted-foreground motion-reduce:animate-none">
              The environment is responding…
            </p>
          </div>
        ) : null}
      </div>

      <div className="space-y-2 border-t border-border p-3">
        {error ? <ErrorNote message={error} /> : null}
        {examples.length && run.transcript.length === 0 && !run.taskDone ? (
          <div role="group" aria-label="Example inputs" className="flex flex-wrap gap-2 max-lg:flex-nowrap max-lg:overflow-x-auto">
            {examples.map((example) => (
              <button
                key={example}
                type="button"
                onClick={() => {
                  setDraft(example);
                  inputRef.current?.focus();
                }}
                disabled={paused}
                className="min-h-11 max-w-full shrink-0 rounded-full max-lg:max-w-[80%] border border-border px-3 py-1 text-left text-xs break-words hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-8"
              >
                {example}
              </button>
            ))}
          </div>
        ) : null}
        <label htmlFor="simulator-input" className="sr-only">
          Your action or message
        </label>
        <textarea
          id="simulator-input"
          ref={inputRef}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={onKeyDown}
          // readOnly (not disabled) while the reply is pending, so the field keeps keyboard focus.
          readOnly={sending}
          disabled={run.taskDone}
          rows={2}
          maxLength={4000}
          autoCapitalize="off"
          spellCheck={false}
          placeholder={run.taskDone ? "Task finished. Choose Next task to keep going." : "Type an action, a question, or a message"}
          className="w-full resize-y rounded-md border border-input bg-background p-2 font-mono text-base outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60 lg:text-sm"
        />
        <div className="flex items-center justify-between gap-2">
          <p className="hidden text-xs text-muted-foreground pointer-fine:block">Enter to send, Shift+Enter for a new line</p>
          <Button type="button" onClick={send} disabled={paused || !draft.trim()} className="ml-auto min-h-11 sm:min-h-9">
            {sending ? "Sending…" : "Send"}
          </Button>
        </div>
      </div>
    </section>
  );
}

function YourInput({ text }: { text: string }) {
  return (
    <pre className="rounded-md bg-muted/60 p-2 font-mono text-sm break-words whitespace-pre-wrap text-foreground">
      <span className="sr-only">You: </span>
      <span aria-hidden="true" className="text-muted-foreground select-none">
        &gt;{" "}
      </span>
      {text}
    </pre>
  );
}
