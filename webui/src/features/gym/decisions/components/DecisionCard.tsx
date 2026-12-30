/** One decision: what was expected, then either the check (when due) or what happened. */
import { ChevronDown } from "lucide-react";
import { ConfirmButton } from "../../progress/components/ConfirmButton";
import { deleteDecisionAction } from "../actions";
import { isReady, OUTCOME_LABELS, type Decision } from "../lib/decisions";
import { ReviewForm } from "./ReviewForm";

export function DecisionCard({ d, today, onChecked }: { d: Decision; today: string; onChecked: (message: string) => void }) {
  const ready = isReady(d, today);
  return (
    <li className="space-y-3 rounded-xl border bg-card p-4 text-sm">
      {!d.result && <p className="text-xs text-muted-foreground">{ready ? `Ready to check since ${d.followUp}.` : `Check on ${d.followUp}.`}</p>}
      <p className="font-medium break-words">{d.choice}</p>
      <p className="break-words">
        <span className="font-medium">Expected:</span> {d.expect} ({d.sure}% sure)
      </p>
      {d.options && <p className="text-muted-foreground break-words">Other options: {d.options}</p>}
      {d.risk && <p className="text-muted-foreground break-words">Could go wrong because: {d.risk}</p>}
      {d.result && (
        <p className="break-words rounded-lg bg-muted/50 p-3">
          <span className="font-medium">{OUTCOME_LABELS[d.result.outcome]}.</span> {d.result.what}
        </p>
      )}
      {ready && (
        <details className="group rounded-lg border p-3" open>
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 font-medium">
            Check what happened
            <ChevronDown className="size-4 shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden />
          </summary>
          <div className="mt-2">
            <ReviewForm id={d.id} onSaved={() => onChecked("Check saved. It moved to Checked.")} />
          </div>
        </details>
      )}
      <div>
        <ConfirmButton label="Delete" confirm="Tap again to delete this decision" action={deleteDecisionAction.bind(null, d.id)} />
      </div>
    </li>
  );
}
