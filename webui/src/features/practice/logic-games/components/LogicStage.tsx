/**
 * Logic Games stage, two columns on desktop (Run layout, docs/v3.2 design_standard.md section 13): the setup
 * form and the record on the left, the question and its replies on the right. Each column scrolls by itself,
 * never the page, and is reachable by keyboard. One footer row (progress on the left, the main action on the
 * right) stays at the bottom. Phones keep the page flow; the layout for phones is not changed here.
 */
import type { ReactNode } from "react";

interface LogicStageProps {
  /** Left column: the setup form. */
  form: ReactNode;
  /** Right column: the question, the answer box and the replies, or a starting example. */
  children: ReactNode;
  /** The record (history, scores), collapsed under the form. */
  side?: ReactNode;
  footer?: ReactNode;
}

const SCROLL_AREA = "min-h-0 min-w-0 space-y-4 lg:overflow-y-auto lg:p-1 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none rounded-xl";

export function LogicStage({ form, children, side, footer }: LogicStageProps) {
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)] lg:items-stretch">
        <section aria-label="Setup" tabIndex={0} className={SCROLL_AREA}>
          {form}
          {side && (
            <details className="group rounded-xl border border-border bg-card">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 rounded-xl px-4 text-sm font-medium focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none lg:min-h-9">
                Your record
                <span className="text-xs font-normal text-muted-foreground group-open:hidden">Show</span>
                <span className="hidden text-xs font-normal text-muted-foreground group-open:inline">Hide</span>
              </summary>
              <div className="space-y-3 border-t border-border p-3">{side}</div>
            </details>
          )}
        </section>
        <section aria-label="Question and replies" tabIndex={0} className={SCROLL_AREA}>
          {children}
        </section>
      </div>
      {footer && (
        <footer className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-border pt-3 text-sm">{footer}</footer>
      )}
    </div>
  );
}
