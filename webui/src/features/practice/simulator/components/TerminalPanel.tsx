"use client";

/**
 * The workspace: the conversation with the simulated environment and one input box. Any text can be
 * sent: an action, a question, a plan, a message, or pasted data. Enter sends; Shift+Enter adds a line.
 */
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import type { SimRun } from "../types";

interface WorkspacePanelProps {
  run: SimRun;
  busy: boolean;
  onSend: (input: string) => void;
}

export function TerminalPanel({ run, busy, onSend }: WorkspacePanelProps) {
  const [draft, setDraft] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const paused = busy || run.taskDone;
  const examples = run.simulator.exampleInputs;

  useEffect(() => {
    const node = scrollRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [run.transcript.length, busy]);

  function send() {
    const value = draft.trim();
    if (!value || paused) return;
    onSend(value);
    setDraft("");
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      send();
    }
  }

  return (
    <section aria-label="Session workspace" className="flex min-h-[420px] flex-col rounded-xl border border-border bg-card">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2 text-xs text-muted-foreground">
        <span className="font-medium text-foreground">{run.simulator.name}</span>
        <span>{run.simulator.field} · simulated, not real</span>
      </header>

      <div ref={scrollRef} role="log" aria-live="polite" className="flex-1 space-y-4 overflow-y-auto p-4 text-sm">
        {run.transcript.length === 0 ? (
          <div className="space-y-2 text-muted-foreground">
            <p>{run.simulator.summary} Work the task in your own way: take actions, ask questions, write your plan, or paste what you have.</p>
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
                <pre className="whitespace-pre-wrap break-words font-sans text-foreground">{entry.output || "(no reply)"}</pre>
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
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={onKeyDown}
          disabled={paused}
          rows={3}
          maxLength={4000}
          placeholder={
            run.taskDone
              ? "Goal met. Get the next task to keep going."
              : "Write an action, a question, or a message. Enter sends, Shift+Enter adds a line."
          }
          className="w-full resize-y rounded-md border border-input bg-background p-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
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
