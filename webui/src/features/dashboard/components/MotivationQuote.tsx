// src/features/dashboard/components/MotivationQuote.tsx
/**
 * Daily-style motivation card. Async server component: it fetches a new quote on
 * every request, so each page refresh shows a different one.
 */
import { Quote } from "lucide-react";
import { fetchMotivationalQuote } from "../lib/quote-api";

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
