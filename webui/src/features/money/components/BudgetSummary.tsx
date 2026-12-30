/** The month's totals and where the money out goes. Read only: it follows the sheet as it is typed. */
import { monthLabel } from "../lib/budget";

export interface SummaryFigures {
  income: number;
  spent: number;
  left: number;
}

export interface SummaryShare {
  label: string;
  amount: number;
  percent: number;
}

export function BudgetSummary({ month, figures, shares }: { month: string; figures: SummaryFigures; shares: SummaryShare[] }) {
  const { income, spent, left } = figures;
  return (
    <section aria-labelledby="budget-summary-heading" className="space-y-3 rounded-xl border bg-card p-4">
      <h2 id="budget-summary-heading" className="text-sm font-semibold text-muted-foreground">
        {monthLabel(month)}
      </h2>
      <dl className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-lg bg-muted/50 p-2">
          <dt className="text-xs text-muted-foreground">Money in</dt>
          <dd className="font-semibold tabular-nums">{income}</dd>
        </div>
        <div className="rounded-lg bg-muted/50 p-2">
          <dt className="text-xs text-muted-foreground">Money out</dt>
          <dd className="font-semibold tabular-nums">{spent}</dd>
        </div>
        <div className="rounded-lg bg-muted/50 p-2">
          <dt className="text-xs text-muted-foreground">Left</dt>
          <dd className={left < 0 ? "font-semibold tabular-nums text-destructive" : "font-semibold tabular-nums"}>{left}</dd>
        </div>
      </dl>
      {/* Kept as a status line so screen readers hear the totals each time they change. */}
      <p role="status" className="text-sm">
        In <strong>{income}</strong>, out <strong>{spent}</strong>, left <strong>{left}</strong>.
        {left < 0 && " More goes out than comes in. Look for one line to reduce, and get free debt advice if bills are at risk."}
      </p>
      {shares.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold">Where the money goes</h3>
          <ul className="space-y-2">
            {shares.map((share, index) => (
              <li key={`${share.label}-${index}`} className="space-y-1 text-sm">
                <div className="flex justify-between gap-2">
                  <span className="min-w-0 truncate">{share.label || "Unnamed line"}</span>
                  <span className="shrink-0 tabular-nums text-muted-foreground">{share.percent}%</span>
                </div>
                <div aria-hidden className="h-2 overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, share.percent)}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
