// src/features/dashboard/components/RandomPromiseCard.tsx
/**
 * Dashboard card: one random open promise from Tasks > Promises, with a button to draw another
 * and a link to the full list. Server component. The data is loaded by the dashboard page.
 */
import Link from "next/link";
import { ArrowRight, Target } from "lucide-react";
import { KIND_LABELS } from "@/features/promise-land/lib/promises";
import type { PromiseItem } from "@/features/promise-land/types";
import { RandomPromise } from "./RandomPromise";

interface RandomPromiseCardProps {
  open: PromiseItem[];
  doneCount: number;
  today: string;
}

export function RandomPromiseCard({ open, doneCount, today }: RandomPromiseCardProps) {
  return (
    <section aria-labelledby="random-promise-heading" className="flex min-w-0 flex-col rounded-2xl border border-border bg-card p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 id="random-promise-heading" className="flex items-center gap-2 text-lg font-semibold">
          <Target className="size-5 text-primary" aria-hidden="true" />
          Promise
        </h2>
        <Link
          href="/tasks/promises"
          className="inline-flex min-h-11 items-center gap-1 rounded-md text-sm font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring max-sm:min-w-11 max-sm:shrink-0 max-sm:justify-end sm:min-h-8 sm:pointer-coarse:min-h-11"
        >
          <span>
            Open<span className="max-sm:sr-only"> Promises</span>
          </span>
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>

      {open.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {doneCount > 0
            ? `All ${doneCount} done. Add a new ${KIND_LABELS.promise.toLowerCase()} on the Promises page when you are ready.`
            : "No promises yet. Write one on the Promises page, for example “Run 5 km by June”, and it shows here."}
        </p>
      ) : (
        <RandomPromise open={open} today={today} />
      )}
    </section>
  );
}
