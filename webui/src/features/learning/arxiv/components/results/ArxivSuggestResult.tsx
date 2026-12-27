// src/features/learning/arxiv/components/results/ArxivSuggestResult.tsx
/**
 * Lists suggested papers: title, authors, date, categories, the AI reason (when there is one),
 * and links to the in-app reader and to arXiv.
 */
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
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
      <h3 className="font-medium break-words">{paper.title}</h3>
      <p className="text-xs break-words text-muted-foreground">
        {authors || "Authors not listed"} · {formatDate(paper.published)} · {paper.primary_category} · {paper.id}
      </p>
      {paper.why_read && (
        <div className="text-sm">
          <p className="font-medium">Why read it (AI, from the abstract)</p>
          <MarkdownContent content={paper.why_read} listen={false} />
        </div>
      )}
      <details className="text-sm">
        <summary className="cursor-pointer text-muted-foreground hover:text-foreground max-md:min-h-11 max-md:content-center">Abstract</summary>
        <p className="mt-1">{paper.abstract}</p>
      </details>
      <div className="flex flex-wrap gap-2">
        <Link href={`/learn/arxiv/paper/${paper.id}`} className={`${buttonVariants({ size: "sm" })} max-md:h-11 max-md:flex-1`}>
          Read and chat
        </Link>
        <a
          href={paper.abs_url}
          target="_blank"
          rel="noopener noreferrer"
          className={`${buttonVariants({ size: "sm", variant: "outline" })} max-md:h-11 max-md:px-4`}
        >
          On arXiv
          <ExternalLink aria-hidden="true" className="ml-1 h-3 w-3" />
        </a>
      </div>
    </li>
  );
}

function toReadingList(result: SuggestResponse): string {
  const items = result.papers.map(
    (p, i) =>
      `${i + 1}. [${p.title.replace(/[[\]]/g, "")}](${p.abs_url})\n   ${p.authors.slice(0, 4).join(", ")} (${p.published.slice(0, 4)})${p.why_read ? `\n   ${p.why_read}` : ""}`,
  );
  return `# Reading list: ${result.interest}\n\n${items.join("\n")}\n`;
}

export function ArxivSuggestResult({ result }: { result: SuggestResponse }) {
  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <h2 className="text-lg font-semibold">{result.interest}</h2>
        <p className="text-xs text-muted-foreground">
          {result.papers.length} {result.papers.length === 1 ? "paper" : "papers"} · Search: <code className="rounded bg-muted px-1 py-0.5 break-all">{result.query_used}</code>
        </p>
        <p className="text-xs text-muted-foreground">
          Titles, authors and abstracts come from arXiv.org. arXiv preprints are not peer reviewed.
        </p>
      </div>
      {result.note && (
        <p role="note" className="rounded-md border border-border bg-muted/40 p-3 text-sm">
          {result.note}
        </p>
      )}
      {result.papers.length > 0 && (
        <ResultActions getText={() => toReadingList(result)} filename={`reading-list-${result.interest}`} />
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
