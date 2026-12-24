"use client";

// src/features/notes/components/SearchResults.tsx
/** Full-text search results with the matching words marked. */
import { searchTerms } from "../lib/search";
import type { SearchHit } from "../types";

/** Highlights every query word found in the text. */
function Marked({ text, query }: { text: string; query: string }) {
  const terms = searchTerms(query).map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (terms.length === 0) return text;
  // The capture group makes split() return the matches at the odd positions.
  return text.split(new RegExp(`(${terms.join("|")})`, "gi")).map((part, i) =>
    i % 2 === 1 ? (
      <mark key={i} className="rounded-sm bg-primary/20 text-foreground">
        {part}
      </mark>
    ) : (
      part
    ),
  );
}

interface SearchResultsProps {
  /** Null while the search is still running. */
  hits: SearchHit[] | null;
  query: string;
  onOpen: (path: string) => void;
}

export function SearchResults({ hits, query, onOpen }: SearchResultsProps) {
  const status =
    hits === null ? "Searching…" : hits.length === 0 ? `No notes match “${query}”.` : `${hits.length} found`;
  return (
    <div className="p-1">
      <p role="status" className="px-2 py-1 text-xs text-muted-foreground">
        {status}
      </p>
      <ul aria-label="Search results" className="space-y-1">
        {hits?.map((hit) => (
          <li key={hit.path}>
            <button
              type="button"
              onClick={() => onOpen(hit.path)}
              className="min-h-11 w-full rounded-md px-2 py-1.5 text-left hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="block truncate text-sm font-medium">
                <Marked text={hit.path.replace(/\.md$/i, "")} query={query} />
              </span>
              {hit.snippet ? (
                <span className="line-clamp-2 text-xs text-muted-foreground">
                  <Marked text={hit.snippet} query={query} />
                </span>
              ) : null}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
