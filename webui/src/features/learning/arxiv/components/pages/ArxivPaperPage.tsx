// src/features/learning/arxiv/components/pages/ArxivPaperPage.tsx
/**
 * One paper: metadata and abstract, the arXiv PDF to read, and a saved chat about it.
 * Loads the paper through a Server Action so the signed-in user's chat is included.
 */
// Adopted design (design-lab, 2026-12-30). Differs on purpose: loading, error and retry use the shared
// LoadingState and ErrorState so a failed fetch says what is still safe; the chat stays beside the paper on desktop.
"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { ExternalLink, ArrowLeft, FileX } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState, ErrorState, LoadingState } from "@/features/common/components/states";
import { chatHeightRef } from "@/hooks/usePhoneViewport";
import { cn } from "@/lib/utils";
import { getPaperAction, type LoadedPaper } from "../../actions/arxiv";
import { PaperChatPanel } from "../chat/PaperChatPanel";

export function ArxivPaperPage({ paperRef }: { paperRef: string }) {
  const [loaded, setLoaded] = useState<LoadedPaper | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, startLoading] = useTransition();
  // Phones show the paper or the chat, one at a time. Both stay mounted.
  const [view, setView] = useState<"paper" | "chat">("paper");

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
    return <LoadingState label="Loading the paper from arXiv…" />;
  }
  if (error) {
    return (
      <div className="space-y-4">
        <ErrorState message={error} onRetry={isLoading ? undefined : load} retryLabel={isLoading ? "Trying again…" : "Try again"} />
        <Link href="/learn/arxiv" className={buttonVariants({ variant: "outline" })}>
          <ArrowLeft aria-hidden="true" className="mr-1 h-4 w-4" />
          Back to suggestions
        </Link>
      </div>
    );
  }
  if (!loaded?.paper) {
    return (
      <div className="space-y-4">
        <EmptyState icon={FileX} title="No paper with that id">
          arXiv does not have a paper with that id. Ids look like 1706.03762. Check the link, or search by topic instead.
        </EmptyState>
        <Link href="/learn/arxiv" className={buttonVariants({ variant: "outline" })}>
          <ArrowLeft aria-hidden="true" className="mr-1 h-4 w-4" />
          Back to suggestions
        </Link>
      </div>
    );
  }

  const { paper, text_status, chat } = loaded;
  const chatView = view === "chat";

  return (
    <div
      ref={chatHeightRef}
      className={cn(
        "space-y-6 max-md:space-y-4",
        chatView &&
          "max-md:-mx-4 max-md:-mt-6 max-md:-mb-[max(1.5rem,env(safe-area-inset-bottom))] max-md:flex max-md:h-[var(--chat-height,calc(100dvh_-_var(--navbar-height)))] max-md:min-h-72 max-md:flex-col max-md:space-y-0 max-md:sm:-mx-6 max-md:sm:-my-8",
      )}
    >
      <div className={cn("space-y-2", chatView && "max-md:space-y-1 max-md:px-4 max-md:pt-1")}>
        <h1 className={cn("text-xl font-semibold break-words", chatView && "max-md:line-clamp-1 max-md:text-sm")}>{paper.title}</h1>
        <p className={cn("text-sm text-muted-foreground", chatView && "max-md:hidden")}>
          Read the paper, then ask questions about it. Chat answers come from its full text.
        </p>
        <Link href="/learn/arxiv" className={cn("inline-flex items-center text-sm text-muted-foreground hover:text-foreground max-md:min-h-11", chatView && "max-md:hidden")}>
          <ArrowLeft aria-hidden="true" className="mr-1 h-4 w-4" />
          All suggestions
        </Link>
        <p className={cn("text-sm text-muted-foreground break-words", chatView && "max-md:hidden")}>
          {paper.authors.join(", ") || "Authors not listed"}
        </p>
        <p className={cn("text-xs text-muted-foreground", chatView && "max-md:hidden")}>
          {paper.id} · {paper.primary_category} · Published {paper.published.slice(0, 10)}
        </p>
        <div className={cn("flex flex-wrap gap-2 pt-1", chatView && "max-md:hidden")}>
          <a href={paper.abs_url} target="_blank" rel="noopener noreferrer" className={cn(buttonVariants({ variant: "outline", size: "sm" }), "max-md:h-11 max-md:px-4")}>
            Open on arXiv
            <ExternalLink aria-hidden="true" className="ml-1 h-3 w-3" />
          </a>
          <a href={paper.pdf_url} target="_blank" rel="noopener noreferrer" className={cn(buttonVariants({ variant: "outline", size: "sm" }), "max-md:h-11 max-md:px-4")}>
            Open PDF
          </a>
        </div>
      </div>

      <div
        role="group"
        aria-label="Show paper or chat"
        className={cn("grid grid-cols-2 gap-1 rounded-lg bg-muted p-1 md:hidden", chatView && "max-md:mx-4 max-md:mt-1")}
      >
        {(["paper", "chat"] as const).map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={view === option}
            onClick={() => setView(option)}
            className={cn(
              "min-h-11 rounded-md text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              view === option ? "bg-background text-foreground shadow-sm" : "text-muted-foreground",
            )}
          >
            {option === "paper" ? "Paper" : "Chat"}
          </button>
        ))}
      </div>

      {/* Desktop: paper on the left, chat beside it. Phones: one of the two, picked above. */}
      <div className={cn("grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:items-start", chatView && "max-md:flex max-md:min-h-0 max-md:flex-1 max-md:flex-col max-md:gap-0")}>
        <div className={cn("min-w-0 space-y-6", chatView && "max-md:hidden")}>
          <section aria-labelledby="abstract-heading" className="space-y-2">
            <h2 id="abstract-heading" className="text-sm font-semibold">Abstract</h2>
            <p className="max-w-prose text-sm leading-relaxed break-words max-md:text-base">{paper.abstract}</p>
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

        <section aria-labelledby="chat-heading" className={cn("min-w-0 space-y-2 lg:sticky lg:top-[calc(var(--navbar-height,4rem)_+_1rem)] lg:max-h-[calc(100vh_-_var(--navbar-height,4rem)_-_2rem)] lg:overflow-y-auto lg:pr-1", "max-md:flex max-md:min-h-0 max-md:flex-1 max-md:flex-col max-md:space-y-0 max-md:pt-2", !chatView && "max-md:hidden")}>
          <h2 id="chat-heading" className="text-sm font-semibold max-md:sr-only">Ask about this paper</h2>
          {text_status === "available" ? (
            <PaperChatPanel paperRef={paper.id} paperTitle={paper.title} initialChat={chat} />
          ) : text_status === "failed" ? (
            <div className="max-md:mx-4">
              <ErrorState
                message="arXiv did not send the paper's text just now, so chat is not ready. The PDF still works."
                onRetry={isLoading ? undefined : load}
                retryLabel={isLoading ? "Trying again…" : "Try again"}
              />
            </div>
          ) : (
            <p role="note" className="rounded-md border border-border bg-muted/40 p-3 text-sm max-md:mx-4">
              Chat is not available for this paper, because its full text could not be read from arXiv&apos;s HTML version. You can still read the PDF.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
