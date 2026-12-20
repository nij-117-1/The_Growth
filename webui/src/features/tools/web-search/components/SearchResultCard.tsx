// src/features/tools/web-search/components/SearchResultCard.tsx
/**
 * Card for one web search result: host breadcrumb, the page title as an
 * external link, and the text snippet. Links open in a new tab. The card
 * uses a neutral icon instead of a favicon, so the browser does not request
 * icons from a third-party service for each result host.
 */
"use client";

import { ExternalLink, Globe } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import type { WebSearchResult } from "../types";

interface SearchResultCardProps {
  result: WebSearchResult;
  rank: number;
}

export function SearchResultCard({ result, rank }: SearchResultCardProps) {
  return (
    <Card className="transition-colors hover:border-foreground/20">
      <CardContent className="flex gap-3 p-4">
        <span className="mt-0.5 text-xs tabular-nums text-muted-foreground" aria-hidden>
          {rank}.
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <Globe className="size-4 shrink-0 text-muted-foreground" aria-hidden />
            <span className="min-w-0 truncate text-xs text-muted-foreground">{result.host}</span>
          </div>

          <h3 className="mt-1 break-words text-base font-semibold leading-snug">
            <a
              href={result.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary underline-offset-4 transition-colors hover:underline"
            >
              {result.title}
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </h3>

          {result.snippet && (
            <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{result.snippet}</p>
          )}

          <p className="mt-1.5 flex items-center gap-1 truncate text-xs text-muted-foreground">
            <ExternalLink className="h-3 w-3 shrink-0" />
            <a
              href={result.url}
              target="_blank"
              rel="noopener noreferrer"
              className="min-w-0 truncate underline-offset-2 hover:underline"
            >
              {result.url}
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
