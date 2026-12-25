import Link from "next/link";
import { ArrowRight } from "lucide-react";

export interface ToolCard {
  title: string;
  blurb: string;
  href: string;
  minutes?: number;
}

export function ToolCards({ items }: { items: ToolCard[] }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => (
        <li key={item.href} className="min-w-0">
          <Link href={item.href} className="flex h-full flex-col gap-1 rounded-xl border bg-card p-4 outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring">
            <span className="flex items-center justify-between gap-2 font-semibold">
              {item.title}
              <ArrowRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            </span>
            <span className="text-sm text-muted-foreground">{item.blurb}</span>
            {item.minutes ? <span className="mt-auto text-xs text-muted-foreground">about {item.minutes} min</span> : null}
          </Link>
        </li>
      ))}
    </ul>
  );
}
