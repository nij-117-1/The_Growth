"use client";

/** The terminal: the command history and one input line. Input pauses while a step runs or a task awaits its next step. */
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ENVIRONMENTS } from "../lib/environments";
import type { SimRun } from "../types";

interface TerminalPanelProps {
  run: SimRun;
  busy: boolean;
  onCommand: (command: string) => void;
}

export function TerminalPanel({ run, busy, onCommand }: TerminalPanelProps) {
  const [command, setCommand] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const profile = ENVIRONMENTS[run.environment];
  const paused = busy || run.taskDone;
  const promptText = run.environment === "custom" ? run.customTool || profile.prompt : profile.prompt;

  useEffect(() => {
    const node = scrollRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [run.transcript.length, busy]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = command.trim();
    if (!value || paused) return;
    onCommand(value);
    setCommand("");
  }

  return (
    <section aria-label="Simulated terminal" className="flex min-h-[360px] flex-col rounded-xl border border-border bg-card">
      <header className="flex items-center justify-between border-b border-border px-4 py-2 text-xs text-muted-foreground">
        <span className="font-medium text-foreground">{profile.label}</span>
        <span>Simulation: output is generated, not a real system</span>
      </header>

      <div ref={scrollRef} role="log" aria-live="polite" className="flex-1 space-y-3 overflow-y-auto p-4 font-mono text-sm">
        {run.transcript.length === 0 ? (
          <div className="space-y-2 text-muted-foreground">
            <p>Type a command to start. For example:</p>
            <ul className="list-disc space-y-1 pl-5">
              {(profile.examples.length ? profile.examples : ["Type the command you would run."]).map((example) => (
                <li key={example}>
                  <code>{example}</code>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          run.transcript.map((entry, index) => (
            <div key={`${entry.at}-${index}`} className="space-y-1">
              <p className="text-foreground">
                <span className="text-muted-foreground">{promptText} $ </span>
                {entry.command}
              </p>
              {entry.stdout ? <pre className="whitespace-pre-wrap break-words text-foreground">{entry.stdout}</pre> : null}
              {entry.stderr ? (
                <pre className="whitespace-pre-wrap break-words text-red-500 dark:text-red-400">{entry.stderr}</pre>
              ) : null}
              {entry.exitCode !== 0 ? (
                <p className="text-xs text-muted-foreground">exit {entry.exitCode}</p>
              ) : null}
            </div>
          ))
        )}
        {busy ? (
          <p role="status" className="text-xs text-muted-foreground">
            Running on the simulated system…
          </p>
        ) : null}
      </div>

      <form onSubmit={submit} className="flex items-center gap-2 border-t border-border p-3">
        <label htmlFor="simulator-command" className="shrink-0 font-mono text-sm text-muted-foreground">
          {promptText} $
        </label>
        <input
          id="simulator-command"
          value={command}
          onChange={(event) => setCommand(event.target.value)}
          disabled={paused}
          autoComplete="off"
          spellCheck={false}
          placeholder={run.taskDone ? "Task complete. Get the next task first." : "Type a command"}
          className="min-h-11 min-w-0 flex-1 bg-transparent font-mono text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60 sm:min-h-8"
        />
        <button
          type="submit"
          disabled={paused || command.trim().length === 0}
          className="min-h-11 rounded-md border border-border px-3 text-sm hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 sm:min-h-8"
        >
          Run
        </button>
      </form>
    </section>
  );
}
