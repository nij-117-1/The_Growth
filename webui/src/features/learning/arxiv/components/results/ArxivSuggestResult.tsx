// src/features/learning/arxiv/components/results/ArxivSuggestResult.tsx
/**
 * Lists suggested papers: title, authors, date, categories, the AI reason (when there is one),
 * and links to the in-app reader and to arXiv.
 */
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { MarkdownContent } from "@/components/ui/markdown-content";
import type { SuggestResponse, SuggestedPaper } from "../../types";

function formatDate(value: string): string {
  if (!value) return "Date unknown";
  const ms = Date.parse(value);
  return Number.isNaN(ms) ? "Date unknown" : new Date(ms).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

function PaperCard({ paper }: { paper: SuggestedPaper }) {
  const authors = paper.authors.slice(0, 4).join(", ") + (paper.authors.length > 4 ? " et al." : "");
  return (
    <li className="space-y-2 rounded-md border border-border bg-card p-3">
      <h3 className="font-medium">{paper.title}</h3>
      <p className="text-xs text-muted-foreground">
        {authors || "Authors not listed"} · {formatDate(paper.published)} · {paper.primary_category} · {paper.id}
      </p>
      {paper.why_read && (
        <div className="text-sm">
          <span className="font-medium">Why read it: </span>
          <MarkdownContent content={paper.why_read} listen={false} className="inline-block align-top" />
        </div>
      )}
      <details className="text-sm">
        <summary className="cursor-pointer text-muted-foreground hover:text-foreground">Abstract</summary>
        <p className="mt-1">{paper.abstract}</p>
      </details>
      <div className="flex flex-wrap gap-2">
        <Link href={`/learning/arxiv/paper/${paper.id}`} className={buttonVariants({ size: "sm" })}>
          Read and chat
        </Link>
        <a
          href={paper.abs_url}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonVariants({ size: "sm", variant: "outline" })}
        >
          On arXiv
          <ExternalLink aria-hidden="true" className="ml-1 h-3 w-3" />
        </a>
      </div>
    </li>
  );
}

export function ArxivSuggestResult({ result }: { result: SuggestResponse }) {
  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <h2 className="text-lg font-semibold">{result.interest}</h2>
        <p className="text-xs text-muted-foreground">
          {result.papers.length} {result.papers.length === 1 ? "paper" : "papers"} · Search: <code className="rounded bg-muted px-1 py-0.5">{result.query_used}</code>
        </p>
      </div>
      {result.note && (
        <p role="note" className="rounded-md border border-border bg-muted/40 p-3 text-sm">
          {result.note}
        </p>
      )}
      {result.papers.length > 0 && (
        <ul className="space-y-3">
          {result.papers.map((paper) => (
            <PaperCard key={paper.id} paper={paper} />
          ))}
        </ul>
      )}
    </div>
  );
}
