// src/features/utilities/rss/components/viewer/FeedItemCard.tsx
/**
 * One row in the reader's article list: source, relative date, title and a
 * short snippet. The whole row is a button that selects the article, so the
 * tap target is the full row (>= 44px). The article itself opens in the
 * reader pane (see ArticleReader), not in a new tab.
 */
"use client";

import { Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import type { RssFeedItem } from "../../types";
import { formatRelativeTime, truncate } from "../../lib/format";

interface FeedItemCardProps {
  item: RssFeedItem;
  selected: boolean;
  onSelect: () => void;
}

export function FeedItemCard({ item, selected, onSelect }: FeedItemCardProps) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-current={selected ? "true" : undefined}
      className={cn(
        "flex min-h-11 w-full flex-col gap-1 rounded-lg border p-3 text-left outline-none transition-colors hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring",
        selected ? "border-primary/50 bg-primary/5 max-lg:border-border max-lg:bg-card" : "border-border bg-card"
      )}
    >
      <span className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
        <span className="font-medium text-foreground">{item.feedName || "Feed"}</span>
        {item.pubDate && (
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3 w-3" aria-hidden />
            {formatRelativeTime(item.pubDate)}
          </span>
        )}
      </span>
      <span className="line-clamp-2 break-words text-sm font-semibold leading-snug">{item.title}</span>
      {item.description && (
        <span className="line-clamp-2 text-sm text-muted-foreground">{truncate(item.description, 160)}</span>
      )}
    </button>
  );
}
