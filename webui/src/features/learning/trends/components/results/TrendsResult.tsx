// src/features/learning/trends/components/results/TrendsResult.tsx
/**
 * Shows a Trends result: the topic and window, an optional note, the AI summary
 * (labelled as AI-written), and the news items with their source and date.
 */
import { ExternalLink } from "lucide-react";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { TIME_WINDOWS, type TrendsResponse } from "../../types";

function formatDate(iso: string | null): string {
  if (!iso) return "Date unknown";
  return new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

export function TrendsResult({ result }: { result: TrendsResponse }) {
  const windowLabel = TIME_WINDOWS.find((w) => w.value === result.time_window)?.label ?? "";

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <h2 className="text-lg font-semibold">{result.topic}</h2>
        <p className="text-xs text-muted-foreground">
          {windowLabel} · {result.items.length} {result.items.length === 1 ? "story" : "stories"} · Searched{" "}
          {formatDate(result.generated_at)}
        </p>
        {result.query_used && (
          <p className="text-xs text-muted-foreground">
            Search query: <code className="rounded bg-muted px-1 py-0.5">{result.query_used}</code>
          </p>
        )}
      </div>

      {result.note && (
        <p role="note" className="rounded-md border border-border bg-muted/40 p-3 text-sm">
          {result.note}
        </p>
      )}

      {result.summary && (
        <section aria-labelledby="trends-summary" className="space-y-2">
          <h3 id="trends-summary" className="text-sm font-semibold">
            Summary
          </h3>
          <p className="text-xs text-muted-foreground">
            AI-written from the headlines and snippets below. Open the links to check any claim.
          </p>
          <MarkdownContent content={result.summary} layout="cards" listen={false} />
        </section>
      )}

      {result.items.length > 0 && (
        <section aria-labelledby="trends-items" className="space-y-2">
          <h3 id="trends-items" className="text-sm font-semibold">
            Latest stories
          </h3>
          <ul className="space-y-2">
            {result.items.map((item) => (
              <li key={item.url} className="rounded-md border border-border bg-card p-3">
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-start gap-1 font-medium underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span>{item.title}</span>
                  <ExternalLink aria-hidden="true" className="mt-1 h-3 w-3 shrink-0" />
                </a>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {item.host} · {formatDate(item.published_at)}
                </p>
                {item.snippet && <p className="mt-1 text-sm">{item.snippet}</p>}
                {item.why_it_matters && (
                  <div className="mt-1 text-sm">
                    <span className="font-medium">Why it matters: </span>
                    <MarkdownContent content={item.why_it_matters} listen={false} />
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
