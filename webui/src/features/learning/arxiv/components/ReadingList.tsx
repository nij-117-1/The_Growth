// src/features/learning/arxiv/components/ReadingList.tsx
/**
 * "Continue reading": papers the user already asked questions about, with how far they got.
 * Shown above the search, so the next step is one tap away. Empty items render nothing.
 */
import Link from "next/link";
import { BookMarked } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import type { ReadingItem } from "../lib/reading-list";

function formatDate(value: string): string {
  const ms = Date.parse(value);
  return Number.isNaN(ms) ? "" : new Date(ms).toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

export function ReadingList({ items, className }: { items: ReadingItem[]; className?: string }) {
  if (items.length === 0) return null;
  return (
    <section aria-labelledby="reading-heading" className={`space-y-2 rounded-lg border border-border bg-card p-3 ${className ?? ""}`}>
      <h2 id="reading-heading" className="flex items-center gap-2 text-sm font-medium">
        <BookMarked aria-hidden="true" className="h-4 w-4 text-muted-foreground" />
        Continue reading
      </h2>
      <ul className="divide-y divide-border">
        {items.map((item) => (
          <li key={item.paper_id} className="flex items-center justify-between gap-3 py-2">
            <div className="min-w-0 space-y-0.5">
              <p className="line-clamp-2 text-sm break-words">{item.paper_title}</p>
              <p className="text-xs text-muted-foreground">
                {item.questions} {item.questions === 1 ? "question" : "questions"} · {formatDate(item.updatedAt)}
              </p>
              <p className="line-clamp-1 text-xs text-muted-foreground break-words">Last: {item.lastQuestion}</p>
            </div>
            <Link
              href={`/learn/arxiv/paper/${item.paper_id}`}
              aria-label={`Continue reading ${item.paper_title}`}
              className={`${buttonVariants({ size: "sm", variant: "outline" })} shrink-0 max-md:h-11 max-md:px-4`}
            >
              Continue
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
