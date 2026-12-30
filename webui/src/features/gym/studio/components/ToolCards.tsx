import Link from "next/link";
import { ArrowRight } from "lucide-react";

export interface ToolCard {
  title: string;
  blurb: string;
  href: string;
  minutes?: number;
  /** A real example task, shown as "Try today". Optional. */
  example?: string;
}

/** Tool cards in a grid. Each card is one link with a 44px-plus tap area. */
export function ToolCards({ items }: { items: ToolCard[] }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => (
        <li key={item.href} className="min-w-0">
          <Link
            href={item.href}
            className="flex h-full min-h-11 flex-col gap-1 rounded-xl border bg-card p-4 outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="flex items-center justify-between gap-2 font-semibold">
              {item.title}
              <ArrowRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            </span>
            <span className="text-sm text-muted-foreground">{item.blurb}</span>
            {item.example ? (
              <span className="mt-1 border-t pt-2 text-sm">
                <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Try today</span>
                <span className="block">{item.example}</span>
              </span>
            ) : null}
            {item.minutes ? <span className="mt-auto pt-1 text-xs text-muted-foreground">about {item.minutes} min</span> : null}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** The same links as compact rows: for secondary tools that need less space. */
export function ToolRows({ items, label }: { items: ToolCard[]; label: string }) {
  return (
    <ul aria-label={label} className="space-y-2">
      {items.map((item) => (
        <li key={item.href}>
          <Link
            href={item.href}
            className="flex min-h-11 items-center justify-between gap-3 rounded-xl border bg-card px-4 py-3 outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="min-w-0">
              <span className="block font-medium">{item.title}</span>
              <span className="block text-sm text-muted-foreground">{item.blurb}</span>
            </span>
            <span className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground">
              {item.minutes ? `about ${item.minutes} min` : null}
              <ArrowRight className="size-4" aria-hidden="true" />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
