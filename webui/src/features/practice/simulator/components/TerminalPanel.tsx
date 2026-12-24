"use client";

/**
 * The workspace: the conversation with the simulated environment and one input box. Any text can be
 * sent: an action, a question, a plan, a message, or pasted data. Enter sends; Shift+Enter adds a line.
 */
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { MarkdownContent } from "@/components/ui/markdown-content";
import type { SimRun } from "../types";

interface WorkspacePanelProps {
  run: SimRun;
  busy: boolean;
  /** Resolves true when the message was sent. A failed send keeps the draft so nothing is retyped. */
  onSend: (input: string) => Promise<boolean>;
}

export function TerminalPanel({ run, busy, onSend }: WorkspacePanelProps) {
  const [draft, setDraft] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const paused = busy || run.taskDone;
  const examples = run.simulator.exampleInputs;

  useEffect(() => {
    const node = scrollRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [run.transcript.length, busy]);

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
    <section aria-label="Session workspace" className="flex flex-col rounded-xl border border-border bg-card lg:min-h-[420px]">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2 text-xs text-muted-foreground">
        <span className="font-medium text-foreground">{run.simulator.name}</span>
        <span>{run.simulator.field} · simulated, not real</span>
      </header>

      {/* Capped height: a long transcript scrolls inside the panel, so the input stays on screen. */}
      <div ref={scrollRef} role="log" aria-live="polite" className="max-h-[min(55dvh,560px)] flex-1 space-y-4 overflow-y-auto p-4 text-sm">
        {run.transcript.length === 0 ? (
          <div className="space-y-2 text-muted-foreground">
            <MarkdownContent
              content={`${run.simulator.summary} Work the task in your own way: take actions, ask questions, write your plan, or paste what you have.`}
              listen={false}
              className="text-sm"
            />
            {examples.length ? (
              <ul className="list-disc space-y-1 pl-5">
                {examples.map((example) => (
                  <li key={example}>{example}</li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : (
          run.transcript.map((entry, index) => (
            <div key={`${entry.at}-${index}`} className="space-y-2">
              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground">You</p>
                <pre className="whitespace-pre-wrap break-words rounded-md bg-muted/40 p-2 font-sans text-foreground">{entry.input}</pre>
              </div>
              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground">{run.simulator.name}</p>
                <MarkdownContent content={entry.output || "(no reply)"} className="text-sm" />
              </div>
            </div>
          ))
        )}
        {busy ? (
          <p role="status" className="text-xs text-muted-foreground">
            Working in the simulation…
          </p>
        ) : null}
      </div>

      <div className="space-y-2 border-t border-border p-3">
        <label htmlFor="simulator-input" className="sr-only">
          Your message to the simulation
        </label>
        <textarea
          id="simulator-input"
          ref={inputRef}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={onKeyDown}
          // readOnly (not disabled) while the reply is pending, so the field keeps keyboard focus.
          readOnly={busy}
          disabled={run.taskDone}
          rows={3}
          maxLength={4000}
          placeholder={
            run.taskDone
              ? "Goal met. Get the next task to keep going."
              : "Write an action, a question, or a message. Press Send (Enter also sends on a computer)."
          }
          className="w-full resize-y rounded-md border border-input bg-background p-2 text-base outline-none sm:text-sm focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
        />
        <div className="flex justify-end">
          <button
            type="button"
            onClick={send}
            disabled={paused || draft.trim().length === 0}
            className="min-h-11 rounded-md border border-border px-4 text-sm hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 sm:min-h-9"
          >
            Send
          </button>
        </div>
      </div>
    </section>
  );
}
