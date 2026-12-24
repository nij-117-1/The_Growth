// src/features/learning/arxiv/components/pages/ArxivPaperPage.tsx
/**
 * One paper: metadata and abstract, the arXiv PDF to read, and a saved chat about it.
 * Loads the paper through a Server Action so the signed-in user's chat is included.
 */
"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { ExternalLink, ArrowLeft } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { getPaperAction, type LoadedPaper } from "../../actions/arxiv";
import { PaperChatPanel } from "../chat/PaperChatPanel";

export function ArxivPaperPage({ paperRef }: { paperRef: string }) {
  const [loaded, setLoaded] = useState<LoadedPaper | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, startLoading] = useTransition();

  const load = useCallback(() => {
    startLoading(async () => {
      try {
        setError(null);
        const outcome = await getPaperAction({ paper: paperRef });
        if (outcome.ok) setLoaded(outcome.data);
        else setError(outcome.error);
      } catch {
        setError("The paper could not be loaded. Check your connection and try again.");
      }
    });
  }, [paperRef]);

  useEffect(() => load(), [load]);

  if (isLoading && !loaded) {
    return <p role="status" className="text-sm text-muted-foreground">Loading the paper…</p>;
  }
  if (error) {
    return (
      <div className="space-y-3">
        <p role="alert" className="text-sm text-destructive">{error}</p>
        <Button type="button" onClick={load} disabled={isLoading} className="mr-2">
          {isLoading ? "Trying again…" : "Try again"}
        </Button>
        <Link href="/learning/arxiv" className={buttonVariants({ variant: "outline" })}>
          <ArrowLeft aria-hidden="true" className="mr-1 h-4 w-4" />
          Back to suggestions
        </Link>
      </div>
    );
  }
  if (!loaded?.paper) {
    return (
      <div className="space-y-3">
        <p className="text-sm">arXiv does not have a paper with that id.</p>
        <Link href="/learning/arxiv" className={buttonVariants({ variant: "outline" })}>
          Back to suggestions
        </Link>
      </div>
    );
  }

  const { paper, text_status, chat } = loaded;
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Link href="/learning/arxiv" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft aria-hidden="true" className="mr-1 h-4 w-4" />
          All suggestions
        </Link>
        <h1 className="text-xl font-semibold">{paper.title}</h1>
        <p className="text-sm text-muted-foreground">
          {paper.authors.join(", ") || "Authors not listed"}
        </p>
        <p className="text-xs text-muted-foreground">
          {paper.id} · {paper.primary_category} · Published {paper.published.slice(0, 10)}
        </p>
        <div className="flex flex-wrap gap-2 pt-1">
          <a href={paper.abs_url} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "outline", size: "sm" })}>
            Open on arXiv
            <ExternalLink aria-hidden="true" className="ml-1 h-3 w-3" />
          </a>
          <a href={paper.pdf_url} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "outline", size: "sm" })}>
            Open PDF
          </a>
        </div>
      </div>

      {/* Desktop: paper on the left, chat beside it. Phones: abstract, chat, then the PDF on request. */}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:items-start">
        <div className="min-w-0 space-y-6">
          <section aria-labelledby="abstract-heading" className="space-y-2">
            <h2 id="abstract-heading" className="text-sm font-semibold">Abstract</h2>
            <p className="max-w-prose text-sm leading-relaxed">{paper.abstract}</p>
          </section>

          <section aria-labelledby="reader-heading" className="hidden space-y-2 lg:block">
            <h2 id="reader-heading" className="text-sm font-semibold">Read</h2>
            <p className="text-xs text-muted-foreground">If the PDF does not appear here, use &quot;Open PDF&quot; above.</p>
            <iframe
              src={paper.pdf_url}
              title={`PDF of ${paper.title}`}
              loading="lazy"
              className="h-[75vh] w-full rounded-md border border-border bg-card"
            />
          </section>
        </div>

        <section aria-labelledby="chat-heading" className="min-w-0 space-y-2 lg:sticky lg:top-[calc(var(--navbar-height,4rem)_+_1rem)] lg:max-h-[calc(100vh_-_var(--navbar-height,4rem)_-_2rem)] lg:overflow-y-auto lg:pr-1">
          <h2 id="chat-heading" className="text-sm font-semibold">Ask about this paper</h2>
          {text_status === "available" ? (
            <PaperChatPanel paperRef={paper.id} paperTitle={paper.title} initialChat={chat} />
          ) : text_status === "failed" ? (
            <div role="alert" className="space-y-2 rounded-md border border-border bg-muted/40 p-3 text-sm">
              <p>arXiv did not send the paper&apos;s text just now, so chat is not ready.</p>
              <Button type="button" variant="outline" onClick={load} disabled={isLoading}>
                {isLoading ? "Trying again…" : "Try again"}
              </Button>
            </div>
          ) : (
            <p role="note" className="rounded-md border border-border bg-muted/40 p-3 text-sm">
              Chat is not available for this paper, because its full text could not be read from arXiv&apos;s HTML version. You can still read the PDF.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
