// src/features/utilities/rss/components/viewer/FeedItemCard.tsx
/**
 * One row in the reader's article list: source, relative date, title and a
 * short snippet. The whole row is a button that selects the article, so the
 * tap target is the full row (>= 44px). The article itself opens in the
 * reader pane (see ArticleReader), not in a new tab.
 */
"use client";

import { Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { RssFeedItem } from "../../types";
import { formatRelativeTime, truncate } from "../../lib/format";

interface FeedItemCardProps {
  item: RssFeedItem;
  selected: boolean;
  /** True when the article has not been opened yet. Shown as a label, not only a colour. */
  unread: boolean;
  onSelect: () => void;
}

export function FeedItemCard({ item, selected, unread, onSelect }: FeedItemCardProps) {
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
        {unread && (
          // Foreground/background tokens: the secondary variant measured 3.0:1 (below the 4.5:1 AA minimum for small text).
          <Badge variant="secondary" className="h-5 bg-foreground px-1.5 text-[11px] text-background">
            Unread
          </Badge>
        )}
        <span className="font-medium text-foreground">{item.feedName || "Feed"}</span>
        {item.pubDate && (
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3 w-3" aria-hidden />
            {formatRelativeTime(item.pubDate)}
          </span>
        )}
      </span>
      <span
        className={cn(
          "line-clamp-2 break-words text-sm leading-snug",
          unread ? "font-semibold" : "font-medium text-muted-foreground"
        )}
      >
        {item.title}
      </span>
      {item.description && (
        <span className="line-clamp-2 text-sm text-muted-foreground">{truncate(item.description, 160)}</span>
      )}
    </button>
  );
}
