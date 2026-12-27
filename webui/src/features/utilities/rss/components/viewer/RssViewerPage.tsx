// src/features/utilities/rss/components/viewer/RssViewerPage.tsx
/**
 * RSS Feed Viewer page. Loads feed providers, fetches their items through the
 * useFeedViewer hook, and renders the FilterBar plus the filtered item list.
 * Shows skeletons while fetching, an error banner on failure, and empty
 * states for "no feeds" / "no results".
 */
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Loader2, Newspaper, RefreshCw, Rss } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";
import { RssTabs } from "../RssTabs";
import { FilterBar } from "./FilterBar";
import { FeedItemCard } from "./FeedItemCard";
import { ArticleReader } from "./ArticleReader";
import { useRssFeeds } from "../../hooks/useRssFeeds";
import { useFeedViewer } from "../../hooks/useFeedViewer";

function ItemSkeletons() {
  return (
    <div className="space-y-3">
      <p role="status" className="sr-only">
        Loading articles…
      </p>
      {Array.from({ length: 5 }).map((_, index) => (
        <Card key={index}>
          <CardContent className="flex gap-4 p-4">
            <Skeleton className="hidden h-20 w-28 shrink-0 rounded-lg sm:block" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-3 w-40" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-2/3" />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export function RssViewerPage() {
  const { feeds, loading: feedsLoading, error: feedsError } = useRssFeeds();
  const {
    filters,
    setFilter,
    items,
    filteredItems,
    loading,
    refreshing,
    error,
    failed,
    availableCategories,
    refreshAll,
  } = useFeedViewer(feeds);

  // Disabled feeds are hidden from the viewer, so they are left out of the
  // channel picker and the "has feeds" checks too.
  const enabledFeeds = useMemo(() => (feeds ?? []).filter((feed) => feed.enabled), [feeds]);
  const hasFeeds = (feeds?.length ?? 0) > 0;
  const hasEnabled = enabledFeeds.length > 0;
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const keyOf = (item: { feedId: string; guid: string }) => `${item.feedId}-${item.guid}`;
  const picked = filteredItems.find((item) => keyOf(item) === selectedKey) ?? null;
  // Desktop always shows an article; phones show the list until one is picked.
  const reading = picked ?? filteredItems[0] ?? null;

  // Below the two-pane width the article is its own screen: the browser's Back
  // closes it, and the list returns to where the reader left it.
  const listScroll = useRef<number | null>(null);
  useEffect(() => {
    const close = () => {
      if (!window.history.state?.rssReader) setSelectedKey(null);
    };
    window.addEventListener("popstate", close);
    return () => window.removeEventListener("popstate", close);
  }, []);
  useEffect(() => {
    const top = listScroll.current;
    if (selectedKey !== null || top === null) return;
    listScroll.current = null;
    requestAnimationFrame(() => window.scrollTo({ top }));
  }, [selectedKey]);

  const openItem = (key: string) => {
    if (window.matchMedia("(max-width: 1023px)").matches) {
      listScroll.current = window.scrollY;
      window.history.pushState({ rssReader: true }, "");
    }
    setSelectedKey(key);
    window.scrollTo({ top: 0 });
  };
  const closeItem = () => {
    if (window.history.state?.rssReader) window.history.back();
    else setSelectedKey(null);
  };

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      {/* Phones: tabs and Refresh share one row; the navbar already names the page. */}
      <div className={picked ? "max-lg:hidden sm:space-y-6" : "max-sm:flex max-sm:items-center max-sm:gap-2 sm:space-y-6"}>
      <RssTabs />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="max-sm:sr-only">
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">RSS Viewer</h1>
          <p className="text-sm text-muted-foreground max-lg:[@media(max-height:500px)]:hidden">
            New posts from the sites you follow, newest first, in one quiet place.
          </p>
        </div>
        <Button variant="outline" className="h-11 max-sm:size-11 sm:h-8" onClick={refreshAll} disabled={refreshing || !hasEnabled || feedsLoading}>
          {refreshing ? <Loader2 className="animate-spin" /> : <RefreshCw />}
          <span className="max-sm:sr-only">Refresh</span>
        </Button>
      </div>
      </div>

      {feedsLoading ? (
        <ItemSkeletons />
      ) : feedsError && !hasFeeds ? (
        <Card role="alert" className="border-destructive/40 bg-destructive/5">
          <CardContent className="p-4 text-sm text-destructive">
            Could not load your feeds: {feedsError}. Refresh the page to try again.
          </CardContent>
        </Card>
      ) : !hasEnabled ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-14 text-center">
            <div className="flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Rss className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-base font-semibold">{hasFeeds ? "All your feeds are disabled" : "No feeds yet"}</h2>
              <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                {hasFeeds
                  ? "Turn a feed back on in the Manager to see its articles here."
                  : "Follow a blog or news site, such as Hacker News or BBC World, and read its new posts here."}
              </p>
            </div>
            <Button asChild variant="outline" className="h-11 sm:h-8">
              <Link href="/utilities/rss/manager">{hasFeeds ? "Open Manager" : "Add your first feed"}</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className={picked ? "max-lg:hidden" : undefined}>
            <FilterBar
              feeds={enabledFeeds}
              filters={filters}
              availableCategories={availableCategories}
              onFilterChange={setFilter}
            />
          </div>

          {error && (
            <Card role="alert" className="border-destructive/40 bg-destructive/5">
              <CardContent className="p-4 text-sm text-destructive">{error}</CardContent>
            </Card>
          )}

          {failed.length > 0 && (
            <p role="status" className="rounded-lg border bg-muted/40 px-3 py-2 text-sm break-words">
              Could not load {failed.join(", ")}. Check the address in the{" "}
              <Link href="/utilities/rss/manager" className="underline underline-offset-4">Manager</Link>.
            </p>
          )}

          {loading ? (
            <ItemSkeletons />
          ) : filteredItems.length === 0 && !error ? (
            <Card>
              <CardContent className="flex flex-col items-center gap-3 py-14 text-center">
                <div className="flex size-12 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                  <Newspaper className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="text-base font-semibold">
                    {items.length === 0 ? "No articles yet" : "No articles match"}
                  </h2>
                  <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                    {items.length === 0
                      ? "The selected feeds returned no posts. Try Refresh later, or check the feed URL in the Manager."
                      : filters.search
                        ? "Try a different search term or widen the time range."
                        : "No posts fit the selected category or time range."}
                  </p>
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 lg:grid-cols-[minmax(320px,400px)_minmax(0,1fr)]">
              <div className={`min-w-0 space-y-2 ${picked ? "hidden lg:block" : ""}`}>
                <p className="text-xs text-muted-foreground" role="status">
                  {filteredItems.length} {filteredItems.length === 1 ? "article" : "articles"}
                </p>
                <div className="space-y-2 lg:max-h-[calc(100dvh-20rem)] lg:overflow-y-auto lg:pr-1">
                  {filteredItems.map((item) => (
                    <FeedItemCard
                      key={keyOf(item)}
                      item={item}
                      selected={reading !== null && keyOf(reading) === keyOf(item)}
                      onSelect={() => openItem(keyOf(item))}
                    />
                  ))}
                </div>
              </div>
              <div className={`min-w-0 lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7rem)] lg:self-start lg:overflow-y-auto ${picked ? "" : "hidden lg:block"}`}>
                <ArticleReader item={reading} onBack={closeItem} />
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
