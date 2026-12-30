/** The person's record: how often each bias was seen through, and past rounds to reopen or delete. */
"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Disclosure } from "@/features/practice/components/Disclosure";
import { cn } from "@/lib/utils";
import { biasLabel, tallyByBias, type BiasRound } from "../../lib/record";

interface BiasRecordProps {
  rounds: BiasRound[];
  unavailable: boolean;
  reviewId: string | null;
  busy: boolean;
  onReview: (id: string) => void;
  onDelete: (id: string) => void;
}

const verdict = (caught: boolean | null) => (caught === null ? "Not judged" : caught ? "Got me" : "Saw through");

export function BiasRecord({ rounds, unavailable, reviewId, busy, onReview, onDelete }: BiasRecordProps) {
  const [confirmId, setConfirmId] = useState<string | null>(null);
  return (
    <aside aria-labelledby="bias-record" className="min-w-0 space-y-3">
      <h2 id="bias-record" className="text-sm font-semibold">Your record</h2>
      {unavailable && rounds.length === 0 ? (
        <p role="alert" className="text-sm text-destructive">Your record could not be loaded. Nothing was changed.</p>
      ) : (
        <>
          <ul className="space-y-2">
            {tallyByBias(rounds).map((item) => (
              <li key={item.bias} className="text-sm">
                <div className="flex justify-between gap-2">
                  <span>{biasLabel[item.bias]}</span>
                  <span className="text-muted-foreground">
                    {item.judged ? `saw through ${item.sawThrough} of ${item.judged}` : item.rounds ? "not judged" : "not tried"}
                  </span>
                </div>
                <div aria-hidden className="mt-1 h-1.5 rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: item.judged ? `${(item.sawThrough / item.judged) * 100}%` : 0 }}
                  />
                </div>
              </li>
            ))}
          </ul>
          {rounds.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Answer a scenario and it is kept here, so you can see which traps still get you.
            </p>
          ) : (
            <Disclosure title={`Past rounds (${rounds.length})`}>
              <ul className="max-h-96 space-y-1 overflow-y-auto">
                {rounds.map((round) => {
                  const summary = `${biasLabel[round.target_bias]} round, ${round.interest}`;
                  return (
                    <li key={round.id} className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-current={round.id === reviewId || undefined}
                        onClick={() => onReview(round.id)}
                        className={cn(
                          "min-h-11 min-w-0 flex-1 rounded-md px-2 py-1 text-left outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring",
                          round.id === reviewId && "bg-muted",
                        )}
                      >
                        <span className="block truncate font-medium">
                          {biasLabel[round.target_bias]} · {verdict(round.caught)}
                        </span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {round.at.slice(0, 10)} · {round.interest}
                        </span>
                      </button>
                      <Button
                        type="button"
                        variant={confirmId === round.id ? "destructive" : "ghost"}
                        disabled={busy}
                        className={cn("h-11 min-w-11 px-2", confirmId !== round.id && "w-11")}
                        aria-label={confirmId === round.id ? `Confirm delete: ${summary}` : `Delete ${summary}`}
                        onBlur={() => setConfirmId(null)}
                        onClick={(event) => {
                          if (confirmId !== round.id) {
                            event.currentTarget.focus();
                            setConfirmId(round.id);
                            return;
                          }
                          setConfirmId(null);
                          onDelete(round.id);
                        }}
                      >
                        {confirmId === round.id ? "Delete?" : <Trash2 className="size-4" aria-hidden />}
                      </Button>
                    </li>
                  );
                })}
              </ul>
            </Disclosure>
          )}
        </>
      )}
    </aside>
  );
}
