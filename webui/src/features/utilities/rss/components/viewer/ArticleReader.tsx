// src/features/utilities/rss/components/viewer/ArticleReader.tsx
/**
 * Reading pane for one RSS article. Shows the text the feed sent as plain
 * text (feed HTML is intentionally not rendered) at a comfortable line length,
 * with a link to the original page. On phones it replaces the list and offers
 * a Back button.
 */
"use client";

import { ArrowLeft, ArrowRight, ExternalLink, Newspaper } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { RssFeedItem } from "../../types";
import { formatDate } from "../../lib/format";

interface ArticleReaderProps {
  item: RssFeedItem | null;
  onBack: () => void;
  /** Opens the next unread article. Omitted when there is none left in the list. */
  onNextUnread?: () => void;
}

export function ArticleReader({ item, onBack, onNextUnread }: ArticleReaderProps) {
  if (!item) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed px-4 py-16 text-center">
        <Newspaper className="h-8 w-8 text-muted-foreground/50" aria-hidden />
        <p className="text-sm text-muted-foreground">Select an article to read it here.</p>
      </div>
    );
  }

  const paragraphs = (item.content || item.description || "").split(/\n{2,}/).filter((part) => part.trim());

  return (
    <article className="break-words space-y-4 rounded-xl border bg-card p-4 sm:p-6">
      <Button type="button" variant="ghost" onClick={onBack} className="-ml-2 h-11 gap-1.5 max-sm:-my-2 lg:hidden">
        <ArrowLeft className="h-4 w-4" />
        Back to articles
      </Button>

      <header className="space-y-2">
        <p className="text-xs text-muted-foreground">
          <span className="font-medium text-foreground">{item.feedName || "Feed"}</span>
          {item.author && ` · ${item.author}`}
          {item.pubDate && formatDate(item.pubDate) && ` · ${formatDate(item.pubDate)}`}
        </p>
        <h2 className="text-xl font-bold leading-snug tracking-tight sm:text-2xl">{item.title}</h2>
      </header>

      {item.media?.url && item.media.type.startsWith("image") ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={item.media.url} alt="" loading="lazy" referrerPolicy="no-referrer" className="max-h-72 w-full rounded-lg border object-cover" />
      ) : null}

      <div className="max-w-[65ch] space-y-3 text-base leading-relaxed">
        {paragraphs.length > 0 ? (
          paragraphs.map((text, index) => <p key={index} className="whitespace-pre-line">{text}</p>)
        ) : (
          <p className="text-muted-foreground">This feed did not include any text. Open the original to read it.</p>
        )}
      </div>

      {item.categories.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {item.categories.slice(0, 6).map((category, index) => (
            <Badge key={`${category}-${index}`} variant="outline">
              {category}
            </Badge>
          ))}
        </div>
      )}

      <div className="flex flex-col gap-2 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
        {item.link && (
          <Button asChild className="h-11 gap-2 sm:h-9">
            <a href={item.link} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="h-4 w-4" />
              Open original
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </Button>
        )}
        {onNextUnread && (
          <Button type="button" variant="outline" className="h-11 gap-2 sm:h-9 sm:ml-auto" onClick={onNextUnread}>
            Next unread article
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Button>
        )}
      </div>
    </article>
  );
}
