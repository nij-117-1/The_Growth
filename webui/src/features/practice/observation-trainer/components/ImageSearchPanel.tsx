// src/features/practice/observation-trainer/components/ImageSearchPanel.tsx
/**
 * Search the web (Openverse, openly licensed images) for a picture to observe. The user picks a result;
 * the server loads it and the panel hands back a File, so the rest of the trainer treats it like an upload.
 */
"use client";

import { useState, type KeyboardEvent } from "react";
import { ExternalLink, Loader2, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { fetchObservationImageAction, searchObservationImagesAction } from "../actions/image-search";
import type { ImageSearchResult } from "../types";

export interface PickedImage {
  file: File;
  source: ImageSearchResult;
}

interface ImageSearchPanelProps {
  disabled?: boolean;
  onPick: (picked: PickedImage) => void;
}

function messageOf(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

function fileNameFor(title: string, mimeType: string): string {
  const extension = mimeType === "image/png" ? "png" : mimeType === "image/webp" ? "webp" : "jpg";
  const base =
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 60) || "image";
  return `${base}.${extension}`;
}

export function ImageSearchPanel({ disabled, onPick }: ImageSearchPanelProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<ImageSearchResult[] | null>(null);
  const [searchedFor, setSearchedFor] = useState("");
  const [searching, setSearching] = useState(false);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const busy = searching || loadingId !== null;

  const search = async () => {
    const term = query.trim();
    if (term.length < 2) {
      setError("Enter at least 2 characters to search.");
      return;
    }
    setError(null);
    setSearching(true);
    try {
      const response = await searchObservationImagesAction({ query: term });
      setResults(response.results);
      setSearchedFor(term);
    } catch (err) {
      setResults(null);
      setError(messageOf(err, "Image search failed. Try again."));
    } finally {
      setSearching(false);
    }
  };

  const pick = async (source: ImageSearchResult) => {
    setError(null);
    setLoadingId(source.id);
    try {
      const loaded = await fetchObservationImageAction({ thumbnailUrl: source.thumbnailUrl });
      const blob = await (await fetch(loaded.dataUrl)).blob();
      const file = new File([blob], fileNameFor(source.title, loaded.mimeType), { type: loaded.mimeType });
      onPick({ file, source });
    } catch (err) {
      setError(messageOf(err, "Could not load that image. Pick another one."));
    } finally {
      setLoadingId(null);
    }
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    // Inside the trainer's form: Enter should search, not submit the observation form.
    if (event.key === "Enter") {
      event.preventDefault();
      void search();
    }
  };

  return (
    <div className="space-y-3">
      <div className="space-y-1.5">
        <Label htmlFor="obs_image_search" className="text-sm font-medium">
          Search for an image
        </Label>
        <div className="flex gap-2">
          <Input
            id="obs_image_search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={onKeyDown}
            placeholder="e.g. crowded market, x-ray of a hand"
            maxLength={120}
            disabled={disabled || busy}
            aria-describedby="obs_image_search_hint"
            className="min-h-11 flex-1 scroll-mb-[var(--form-bar-clearance,6rem)] sm:min-h-9"
          />
          <Button
            type="button"
            variant="outline"
            onClick={() => void search()}
            disabled={disabled || busy || query.trim().length < 2}
            className="min-h-11 shrink-0 gap-1.5 sm:min-h-9"
          >
            {searching ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Search className="h-4 w-4" aria-hidden />}
            Search
          </Button>
        </div>
        <p id="obs_image_search_hint" className="text-sm text-muted-foreground sm:text-xs">
          Searches Openverse, an index of openly licensed images. Your search words are sent to Openverse. Each image
          shows its licence and creator.
        </p>
      </div>

      {error ? (
        <p role="alert" className="text-sm text-destructive sm:text-xs">
          {error}
        </p>
      ) : null}

      {searching ? (
        <p role="status" className="text-sm text-muted-foreground">
          Searching…
        </p>
      ) : null}

      {loadingId !== null ? (
        <p role="status" className="text-sm text-muted-foreground">
          Loading the chosen image…
        </p>
      ) : null}

      {!searching && results === null ? (
        <p className="text-sm text-muted-foreground sm:text-xs">Try “crowded market”, “street scene”, or “x-ray of a hand”.</p>
      ) : null}

      {!searching && results !== null && results.length === 0 ? (
        <p role="status" className="text-sm text-muted-foreground">
          No images found for “{searchedFor}”. Try broader words.
        </p>
      ) : null}

      {!searching && results !== null && results.length > 0 ? (
        <>
          <p role="status" className="text-sm text-muted-foreground sm:text-xs">
            {results.length} images for “{searchedFor}”. Choose one to load it for observation.
          </p>
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3" aria-busy={loadingId !== null}>
            {results.map((result) => {
              const loading = loadingId === result.id;
              return (
                <li key={result.id} className="flex flex-col overflow-hidden rounded-lg border border-border bg-card">
                  <button
                    type="button"
                    onClick={() => void pick(result)}
                    disabled={disabled || busy}
                    aria-label={`Use image: ${result.title}`}
                    className="flex flex-1 flex-col text-left outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={result.thumbnailUrl}
                      alt=""
                      loading="lazy"
                      className="h-28 w-full object-cover sm:h-32"
                    />
                    <span className="block truncate px-2 pt-2 text-sm font-medium">{result.title}</span>
                    <span className="block truncate px-2 pb-2 text-xs text-muted-foreground">
                      {loading ? "Loading image…" : result.creator ?? "Unknown creator"}
                    </span>
                  </button>
                  <div className="flex items-center justify-between gap-2 border-t border-border px-2 py-1 text-xs text-muted-foreground">
                    <span className="truncate">{result.license}</span>
                    <a
                      href={result.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded underline-offset-2 hover:underline focus-visible:ring-2 focus-visible:ring-ring sm:min-h-8"
                    >
                      Source
                      <ExternalLink className="h-3 w-3" aria-hidden />
                      <span className="sr-only">(opens in a new tab)</span>
                    </a>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      ) : null}
    </div>
  );
}
