// src/features/learning/trends/components/results/TrendsResult.tsx
/**
 * Shows a Trends result: the topic and window, an optional note, the AI summary
 * (labelled as AI-written), and the news items with their source and date.
 */
import { ExternalLink } from "lucide-react";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { Button } from "@/components/ui/button";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import { TIME_WINDOWS, type TimeWindow, type TrendsResponse } from "../../types";

function formatDate(iso: string | null): string {
  if (!iso) return "Date unknown";
  return new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

const WIDER: Record<TimeWindow, TimeWindow | null> = { d: "w", w: "m", m: "y", y: null };
/** Below this many stories, the result offers the next wider window. */
const THIN_RESULT = 3;

function toBrief(result: TrendsResponse): string {
  const stories = result.items
    .map((item) => `- [${item.title.replace(/[[\]]/g, "")}](<${item.url}>) (${item.host}, ${formatDate(item.published_at)})`)
    .join("\n");
  const summary = result.summary ? `${result.summary}\n\n` : "";
  return `# News brief: ${result.topic}\n\nSearched ${formatDate(result.generated_at)}. Summary is AI-written.\n\n${summary}## Stories\n\n${stories}\n`;
}

interface TrendsResultProps {
  result: TrendsResponse;
  onRefresh: () => void;
  onSearchWindow: (timeWindow: TimeWindow) => void;
  busy: boolean;
}

export function TrendsResult({ result, onRefresh, onSearchWindow, busy }: TrendsResultProps) {
  const windowLabel = TIME_WINDOWS.find((w) => w.value === result.time_window)?.label ?? "";

  const wider = WIDER[result.time_window];
  const widerLabel = TIME_WINDOWS.find((w) => w.value === wider)?.label.toLowerCase();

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
            Search query: <code className="rounded bg-muted px-1 py-0.5 max-md:break-all">{result.query_used}</code>
          </p>
        )}
      </div>

      {result.note && (
        <p role="note" className="rounded-md border border-border bg-muted/40 p-3 text-sm">
          {result.note}
        </p>
      )}

      {result.items.length > 0 && (
        <ResultActions
          getText={() => toBrief(result)}
          filename={`news-${result.topic}`}
          onRegenerate={onRefresh}
          regenerateDisabled={busy}
        />
      )}

      {wider && result.items.length < THIN_RESULT && (
        <div className="space-y-1">
          <Button type="button" variant="outline" className="h-11 w-full sm:h-9 sm:w-auto" disabled={busy} onClick={() => onSearchWindow(wider)}>
            {result.items.length === 0 ? `Search the ${widerLabel}` : `Too few stories? Search the ${widerLabel}`}
          </Button>
        </div>
      )}

      {result.summary && (
        <section aria-labelledby="trends-summary" className="space-y-2">
          <h3 id="trends-summary" className="text-sm font-semibold">
            Summary
          </h3>
          <p className="text-xs text-muted-foreground">
            AI-written from the headlines and snippets below. Open the links to check any claim.
          </p>
          <div className="rounded-lg border border-border bg-card p-4">
            <MarkdownContent content={result.summary} layout="prose" size="compact" listen={false} />
          </div>
        </section>
      )}

      {result.items.length > 0 && (
        <section aria-labelledby="trends-items" className="space-y-2">
          <h3 id="trends-items" className="text-sm font-semibold">
            Latest stories
          </h3>
          <ul className="space-y-2">
            {result.items.map((item) => (
              <li key={item.url} className="rounded-md border border-border bg-card p-3 max-md:break-words">
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-start gap-1 font-medium max-md:min-h-11 max-md:break-words underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
                    <MarkdownContent content={item.why_it_matters} listen={false} layout="prose" size="compact" />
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
