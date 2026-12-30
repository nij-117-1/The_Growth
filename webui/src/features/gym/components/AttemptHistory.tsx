// src/features/gym/components/AttemptHistory.tsx
/** Past attempts for one exercise: a visible count, each attempt collapsed, delete with a second tap, and an example when empty. */
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Attempt } from "../types";
import type { ProgressSummary } from "../lib/progress";

const localDay = (iso: string) => new Date(iso).toLocaleDateString();

interface Props {
  attempts: Attempt[];
  summary: ProgressSummary;
  pending: boolean;
  /** The attempt waiting for a second tap to delete, or "". */
  confirmId: string;
  onStartDelete: (id: string) => void;
  onDelete: (id: string) => void;
}

export function AttemptHistory({ attempts, summary, pending, confirmId, onStartDelete, onDelete }: Props) {
  return (
    <aside aria-label="Past attempts" className="min-w-0 space-y-2">
      <h2 className="font-semibold">Past attempts</h2>
      {attempts.length === 0 ? (
        <>
          <p className="text-sm text-muted-foreground">Nothing saved yet. Your first attempt will appear here.</p>
          <section aria-label="Example feedback" className="space-y-2 rounded-xl border border-dashed bg-card p-4 text-sm">
            <div>
              <p className="font-medium">What feedback looks like</p>
              <p className="text-xs text-muted-foreground">An example, not your work.</p>
            </div>
            <dl className="space-y-2">
              <div>
                <dt className="font-medium">What worked</dt>
                <dd className="text-muted-foreground">The first line states the main idea clearly.</dd>
              </div>
              <div>
                <dt className="font-medium">Improve</dt>
                <dd className="text-muted-foreground">The last line repeats the point. Cut it.</dd>
              </div>
              <div>
                <dt className="font-medium">Try next</dt>
                <dd className="text-muted-foreground">Write one more version in half the words.</dd>
              </div>
            </dl>
          </section>
        </>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            {summary.saved} saved · {summary.withFeedback} with AI feedback
          </p>
          {attempts.map((attempt) => (
            <details key={attempt.id} className="rounded-lg border bg-card p-3">
              <summary className="flex min-h-11 cursor-pointer items-center text-sm font-medium sm:min-h-6">
                {localDay(attempt.createdAt)} · {attempt.response.slice(0, 40)}
              </summary>
              <div className="mt-2 space-y-2 text-sm">
                <p className="text-muted-foreground">{attempt.prompt}</p>
                <p className="whitespace-pre-wrap break-words">{attempt.response}</p>
                {attempt.feedback && <p className="text-muted-foreground">Improve: {attempt.feedback.improve}</p>}
                <Button
                  variant={confirmId === attempt.id ? "destructive" : "ghost"}
                  className="h-11 sm:h-9"
                  disabled={pending}
                  onClick={() => (confirmId === attempt.id ? onDelete(attempt.id) : onStartDelete(attempt.id))}
                >
                  <Trash2 aria-hidden="true" />
                  {confirmId === attempt.id ? `Tap again to delete ${localDay(attempt.createdAt)}` : "Delete"}
                </Button>
              </div>
            </details>
          ))}
        </>
      )}
    </aside>
  );
}
