// src/features/dashboard/components/MotivationQuote.tsx
/**
 * Daily-style motivation card. Async server component: it fetches a new quote on
 * every request, so each page refresh shows a different one.
 */
import { Quote } from "lucide-react";
import { fetchMotivationalQuote } from "../lib/quote-api";

/**
 * Same height as the loaded card, so the Suspense fallback does not shift the page.
 * Hidden from assistive tech; the page's other content stays usable meanwhile.
 */
export function MotivationQuoteSkeleton() {
  return (
    <div aria-hidden="true" className="min-h-[9.5rem] animate-pulse rounded-2xl border border-border bg-card p-5 sm:p-6 motion-reduce:animate-none">
      <div className="mb-3 h-4 w-28 rounded bg-muted" />
      <div className="space-y-2">
        <div className="h-6 w-11/12 rounded bg-muted" />
        <div className="h-6 w-2/3 rounded bg-muted" />
        <div className="h-4 w-1/4 rounded bg-muted" />
      </div>
    </div>
  );
}

export async function MotivationQuote() {
  const quote = await fetchMotivationalQuote();

  return (
    <section aria-labelledby="motivation-heading" className="rounded-2xl border border-border bg-card p-5 sm:p-6">
      <h2 id="motivation-heading" className="mb-3 flex items-center gap-2 text-sm font-semibold text-muted-foreground">
        <Quote className="size-4 text-primary" aria-hidden="true" />
        Motivation
      </h2>
      <figure className="space-y-2">
        <blockquote className="text-lg font-medium leading-snug sm:text-xl">&ldquo;{quote.text}&rdquo;</blockquote>
        <figcaption className="text-sm text-muted-foreground">&mdash; {quote.author}</figcaption>
      </figure>
    </section>
  );
}
