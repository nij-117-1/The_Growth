// src/features/utilities/web-search/components/SearchResultCard.tsx
/**
 * Card for one web search result: host breadcrumb, the page title as an
 * external link, the text snippet, and the full address. Links open in a new tab. The card
 * uses a neutral icon instead of a favicon, so the browser does not request
 * icons from a third-party service for each result host.
 */
"use client";

import { Copy, ExternalLink, Globe } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { WebSearchResult } from "../types";

interface SearchResultCardProps {
  result: WebSearchResult;
  rank: number;
}

async function copyLink(url: string) {
  try {
    await navigator.clipboard.writeText(url);
    toast.success("Link copied.");
  } catch {
    toast.error("Could not copy. Select the link and copy it by hand.");
  }
}

export function SearchResultCard({ result, rank }: SearchResultCardProps) {
  return (
    <Card className="transition-colors hover:border-foreground/20 max-sm:py-0">
      <CardContent className="flex gap-3 p-4 max-sm:gap-2 max-sm:p-3">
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
              className="block py-2 text-primary underline-offset-4 transition-colors hover:underline sm:inline sm:py-0"
            >
              {result.title}
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </h3>

          {result.snippet && (
            <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{result.snippet}</p>
          )}

          <div className="mt-1 flex min-w-0 items-center gap-2">
            <p className="flex min-w-0 flex-1 items-center gap-1 text-xs text-muted-foreground">
              <ExternalLink className="h-3 w-3 shrink-0" aria-hidden />
              <span className="truncate">{result.url}</span>
            </p>
            <Button
              variant="ghost"
              size="sm"
              className="shrink-0 gap-1.5 text-xs"
              aria-label={`Copy link to ${result.title}`}
              onClick={() => void copyLink(result.url)}
            >
              <Copy className="size-3.5" aria-hidden /> Copy link
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
