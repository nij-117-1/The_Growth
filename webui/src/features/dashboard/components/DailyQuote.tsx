// src/features/dashboard/components/DailyQuote.tsx
/**
 * One quote as a quiet line under the Overview greeting. It has no card, so the next step
 * stays near the top. MotivationQuote (the card) is still used by the By skill view.
 */
import { fetchMotivationalQuote } from "../lib/quote-api";

/** Reserves the height of a two-line quote with its author, so the page does not jump. */
export function DailyQuoteSkeleton() {
  return <div aria-hidden="true" className="min-h-[4.5rem] animate-pulse rounded-lg bg-muted/60 motion-reduce:animate-none" />;
}

export async function DailyQuote() {
  const quote = await fetchMotivationalQuote();

  return (
    <figure aria-label="Motivation" className="border-l-2 border-primary/60 pl-3">
      <blockquote className="text-base font-medium leading-snug sm:text-lg">&ldquo;{quote.text}&rdquo;</blockquote>
      <figcaption className="text-sm text-muted-foreground">&mdash; {quote.author}</figcaption>
    </figure>
  );
}
