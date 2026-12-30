"use client";
/** A marked Signal Desk set: the score, what to do differently, and each message with its reason. */
import type { Ref } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { CODE_NAMES, LEVELS, type Level } from "../lib/ciphers";
import type { Score } from "../lib/signals";
import type { SetResult } from "../signal-actions";

export type Marked = SetResult & { flags: boolean[]; level: Level };

function advice({ misses, falseAlarms }: Score): string {
  if (!misses && !falseAlarms) return "A clean sweep: every code caught and nothing flagged by mistake.";
  if (misses && falseAlarms) return "Some codes got through and some ordinary messages were flagged. Run a test on the bench before deciding.";
  if (misses) return "Some codes got through. When a message reads too normally or not at all, try the bench before passing it.";
  return "You flagged ordinary messages. Odd-looking is not enough: flag only when something is hidden in the form.";
}

interface Props {
  marked: Marked;
  headingRef: Ref<HTMLHeadingElement>;
  pending: boolean;
  onNext: (level: Level) => void;
}

export function SignalReview({ marked, headingRef, pending, onNext }: Props) {
  const { score, signals, flags, level } = marked;
  const right = score.hits + score.cleared;
  const harder = right === signals.length && level < 3 ? ((level + 1) as Level) : null;
  const tallies = [
    ["Codes caught", score.hits],
    ["Codes missed", score.misses],
    ["False alarms", score.falseAlarms],
    ["Clean passed", score.cleared],
  ] as const;

  return (
    <section data-desk className="scroll-mt-24 space-y-4 rounded-xl border bg-card p-4">
      <div className="space-y-1">
        <h2 ref={headingRef} tabIndex={-1} className="text-2xl font-bold tracking-tight outline-none">{right} of {signals.length} judged correctly</h2>
        <p className="text-sm text-muted-foreground">{advice(score)}</p>
      </div>
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {tallies.map(([label, count]) => (
          <div key={label} className="flex flex-col-reverse rounded-lg bg-muted p-3">
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="text-2xl font-semibold tabular-nums">{count}</dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-wrap gap-2">
        {harder && <Button className="h-11" disabled={pending} onClick={() => onNext(harder)}>Try level {harder}: {LEVELS[harder].title}</Button>}
        <Button className="h-11" variant={harder ? "outline" : "default"} disabled={pending} onClick={() => onNext(level)}>Next set at level {level}</Button>
      </div>
      <ol className="grid items-start gap-2 lg:grid-cols-2">
        {signals.map((signal, i) => {
          const good = signal.coded === flags[i];
          return (
            <li key={signal.text}>
              <details open={!good} className={cn("rounded-lg border px-3", !good && "border-destructive")}>
                <summary className="min-h-11 cursor-pointer py-3 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/60">
                  #{i + 1} was {signal.coded ? "coded" : "clean"}: you were {good ? "right" : "wrong"}
                </summary>
                <div className="space-y-2 pb-3 text-sm">
                  <p className="whitespace-pre-wrap break-words rounded-md bg-muted p-2 font-mono">{signal.text}</p>
                  {signal.kind && <p className="font-medium">{CODE_NAMES[signal.kind]}</p>}
                  <ul className="space-y-1">{signal.why.filter((line) => !line.startsWith("Code: ")).map((line) => <li key={line}>{line}</li>)}</ul>
                </div>
              </details>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
