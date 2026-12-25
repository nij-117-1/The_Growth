"use client";
/** Save buttons, progress, errors and AI feedback for the dedicated Create screens. */
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { useSaveAttempt } from "./useSaveAttempt";

export function SavePanel({
  saver,
  exerciseId,
  disabled,
  onSave,
}: {
  saver: ReturnType<typeof useSaveAttempt>;
  exerciseId: string;
  disabled: boolean;
  onSave: (useAi: boolean) => void;
}) {
  const { attempt, error, busy, pending } = saver;
  const feedback = attempt?.feedback;
  return (
    <div className="space-y-3">
      <p className="text-xs text-muted-foreground">“Get AI feedback” sends your task and ideas to your AI model.</p>
      <div className="flex flex-wrap gap-2">
        <Button className="h-11" onClick={() => onSave(true)} disabled={disabled || pending}>
          Get AI feedback
        </Button>
        <Button variant="outline" className="h-11" onClick={() => onSave(false)} disabled={disabled || pending}>
          Save only
        </Button>
      </div>
      <p role="status" className={pending ? "flex items-center gap-2 text-sm text-muted-foreground" : "text-sm"}>
        {pending ? (
          <>
            <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
            {busy}
          </>
        ) : attempt ? (
          "Saved to your work."
        ) : null}
      </p>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {feedback && (
        <section aria-label="Feedback" className="space-y-3 rounded-xl border bg-card p-4">
          <h2 className="font-semibold">
            AI feedback <span className="text-xs font-normal text-muted-foreground">can be wrong</span>
          </h2>
          {(
            [
              ["What worked", feedback.strength],
              ["Improve", feedback.improve],
              ["Try next", feedback.nextStep],
              ["Example", feedback.example],
            ] as const
          ).map(
            ([label, value]) =>
              value && (
                <div key={label}>
                  <h3 className="text-sm font-medium">{label}</h3>
                  <p className="whitespace-pre-wrap break-words text-sm text-muted-foreground">{value}</p>
                </div>
              ),
          )}
        </section>
      )}
      <Link
        href={`/gym/x/${exerciseId}`}
        className="inline-flex min-h-11 items-center rounded text-sm text-muted-foreground underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        See saved work
      </Link>
    </div>
  );
}
