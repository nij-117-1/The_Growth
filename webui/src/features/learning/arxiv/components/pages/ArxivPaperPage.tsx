// src/features/learning/arxiv/components/pages/ArxivPaperPage.tsx
/**
 * One paper: metadata and abstract, the arXiv PDF to read, and a saved chat about it.
 * Loads the paper through a Server Action so the signed-in user's chat is included.
 */
"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { ExternalLink, ArrowLeft } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { getPaperAction } from "../../actions/arxiv";
import type { Paper, PaperChat } from "../../types";
import { PaperChatPanel } from "../chat/PaperChatPanel";

interface LoadedPaper {
  paper: Paper | null;
  text_available: boolean;
  chat: PaperChat | null;
}

export function ArxivPaperPage({ paperRef }: { paperRef: string }) {
  const [loaded, setLoaded] = useState<LoadedPaper | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, startLoading] = useTransition();

  useEffect(() => {
    startLoading(async () => {
      try {
        setError(null);
        setLoaded(await getPaperAction({ paper: paperRef }));
      } catch (err) {
        setError(err instanceof Error ? err.message : "The paper could not be loaded.");
      }
    });
  }, [paperRef]);

  if (isLoading && !loaded) {
    return <p role="status" className="text-sm text-muted-foreground">Loading the paper…</p>;
  }
  if (error) {
    return (
      <div className="space-y-3">
        <p role="alert" className="text-sm text-destructive">{error}</p>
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

  const { paper, text_available, chat } = loaded;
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
            Download PDF
          </a>
        </div>
      </div>

      <section aria-labelledby="abstract-heading" className="space-y-2">
        <h2 id="abstract-heading" className="text-sm font-semibold">Abstract</h2>
        <p className="text-sm leading-relaxed">{paper.abstract}</p>
      </section>

      <section aria-labelledby="reader-heading" className="space-y-2">
        <h2 id="reader-heading" className="text-sm font-semibold">Read</h2>
        <iframe
          src={paper.pdf_url}
          title={`PDF of ${paper.title}`}
          className="h-[70vh] w-full rounded-md border border-border bg-card"
        />
      </section>

      <section aria-labelledby="chat-heading" className="space-y-2">
        <h2 id="chat-heading" className="text-sm font-semibold">Ask about this paper</h2>
        {text_available ? (
          <PaperChatPanel paperRef={paper.id} paperTitle={paper.title} initialChat={chat} />
        ) : (
          <p role="note" className="rounded-md border border-border bg-muted/40 p-3 text-sm">
            Chat is not available for this paper, because arXiv has no HTML version of its full text. You can still read the PDF above.
          </p>
        )}
      </section>
    </div>
  );
}
