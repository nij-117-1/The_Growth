// src/features/utilities/rss/components/viewer/RssViewerPage.tsx
/**
 * RSS Feed Viewer page. Loads feed providers, fetches their items through the
 * useFeedViewer hook, and renders the FilterBar plus the filtered item list.
 * Shows skeletons while fetching, an error banner on failure, and empty
 * states for "no feeds" / "no results" / "all caught up". Opening an article
 * marks it read (useReadState); the header shows how many are still unread.
 */
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Loader2, Newspaper, Plus, RefreshCw, Rss } from "lucide-react";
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
import { useReadState } from "../../hooks/useReadState";
import { itemKey } from "../../lib/read-state";
import { SUGGESTED_FEEDS, suggestedFeedInput, type SuggestedFeed } from "../../lib/suggested-feeds";
import type { RssFeedItem } from "../../types";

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

// Adopted design (design-lab, 2026-12-30). Differs on purpose: a one-tap "Follow" for suggested feeds in the empty state (no trip to the Manager first); read/unread tracking with an "Unread" label, an unread count in the header, "Unread only", "Mark all read", and "Next unread article"; a "caught up" success state. Layout, navigation and the two-pane reader are unchanged.
export function RssViewerPage() {
  const { feeds, loading: feedsLoading, error: feedsError, createFeed } = useRssFeeds();
  const { readKeys, ready: readReady, markRead } = useReadState();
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

  const [unreadOnly, setUnreadOnly] = useState(false);
  const [followingUrl, setFollowingUrl] = useState<string | null>(null);
  const [followError, setFollowError] = useState<string | null>(null);

  // Disabled feeds are hidden from the viewer, so they are left out of the
  // channel picker and the "has feeds" checks too.
  const enabledFeeds = useMemo(() => (feeds ?? []).filter((feed) => feed.enabled), [feeds]);
  const hasFeeds = (feeds?.length ?? 0) > 0;
  const hasEnabled = enabledFeeds.length > 0;
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const picked = filteredItems.find((item) => itemKey(item) === selectedKey) ?? null;
  // Desktop always shows an article; phones show the list until one is picked.
  const reading = picked ?? filteredItems[0] ?? null;
  const readingKey = reading ? itemKey(reading) : null;
  const isUnread = (item: RssFeedItem) => !readKeys.has(itemKey(item));

  const unreadTotal = filteredItems.filter(isUnread).length;
  // "Unread only" hides read articles, but an article the person opened stays so it does not vanish mid-read.
  const listItems = unreadOnly
    ? filteredItems.filter((item) => isUnread(item) || itemKey(item) === selectedKey)
    : filteredItems;
  const readingIndex = reading ? filteredItems.indexOf(reading) : -1;
  const nextUnread = filteredItems.slice(readingIndex + 1).find(isUnread) ?? null;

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

  const openItem = (item: RssFeedItem) => {
    const key = itemKey(item);
    if (!readKeys.has(key)) markRead([key]);
    if (window.matchMedia("(max-width: 1023px)").matches && !window.history.state?.rssReader) {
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
  // Closing the open article lets "Unread only" show the caught-up state once everything is read.
  const markAllRead = () => {
    markRead(filteredItems.filter(isUnread).map(itemKey));
    if (picked) closeItem();
  };

  const follow = async (suggestion: SuggestedFeed) => {
    setFollowingUrl(suggestion.url);
    setFollowError(null);
    const failure = await createFeed(suggestedFeedInput(suggestion));
    setFollowingUrl(null);
    if (failure) setFollowError(failure);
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
          <CardContent className="flex flex-col items-center gap-3 py-14 text-center max-sm:py-8">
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
            {hasFeeds ? (
              <Button asChild variant="outline" className="h-11 sm:h-8">
                <Link href="/general/rss/manager">Open Manager</Link>
              </Button>
            ) : (
              <>
                <div className="flex flex-wrap justify-center gap-2">
                  {SUGGESTED_FEEDS.map((suggestion) => (
                    <Button
                      key={suggestion.url}
                      type="button"
                      variant="outline"
                      className="h-11 sm:h-8"
                      onClick={() => void follow(suggestion)}
                      disabled={followingUrl !== null}
                    >
                      {followingUrl === suggestion.url ? <Loader2 className="animate-spin" /> : <Plus />}
                      Follow {suggestion.label}
                    </Button>
                  ))}
                </div>
                {followError && (
                  <p role="alert" className="max-w-sm text-sm text-destructive break-words">
                    {followError}
                  </p>
                )}
                <Button asChild variant="ghost" className="h-11 sm:h-8">
                  <Link href="/general/rss/manager">Add your own feed</Link>
                </Button>
              </>
            )}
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
              <Link href="/general/rss/manager" className="underline underline-offset-4">Manager</Link>.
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
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm text-muted-foreground" role="status">
                    {readReady && (
                      unreadTotal > 0 ? (
                        <span className="font-semibold text-foreground">{unreadTotal} unread · </span>
                      ) : (
                        <span>All read · </span>
                      )
                    )}
                    {filteredItems.length} {filteredItems.length === 1 ? "article" : "articles"}
                  </p>
                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      variant={unreadOnly ? "secondary" : "ghost"}
                      size="sm"
                      className="h-11 sm:h-8 focus-visible:ring-ring"
                      aria-pressed={unreadOnly}
                      onClick={() => setUnreadOnly((value) => !value)}
                      disabled={!readReady}
                    >
                      Unread only
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-11 sm:h-8 focus-visible:ring-ring"
                      onClick={markAllRead}
                      disabled={unreadTotal === 0}
                    >
                      Mark all read
                    </Button>
                  </div>
                </div>

                {listItems.length === 0 ? (
                  <Card>
                    <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
                      <div className="flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                        <Check className="h-6 w-6" />
                      </div>
                      <div>
                        <h2 className="text-base font-semibold">You&apos;re all caught up</h2>
                        <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                          Every article in this list is read. New posts appear here after the next refresh.
                        </p>
                      </div>
                      <Button type="button" variant="outline" className="h-11 sm:h-8" onClick={() => setUnreadOnly(false)}>
                        Show all articles
                      </Button>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="space-y-2 lg:max-h-[calc(100dvh-22rem)] lg:overflow-y-auto lg:pr-1">
                    {listItems.map((item) => (
                      <FeedItemCard
                        key={itemKey(item)}
                        item={item}
                        selected={readingKey === itemKey(item)}
                        unread={isUnread(item)}
                        onSelect={() => openItem(item)}
                      />
                    ))}
                  </div>
                )}
              </div>
              <div className={`min-w-0 lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7rem)] lg:self-start lg:overflow-y-auto ${picked ? "" : "hidden lg:block"}`}>
                <ArticleReader
                  item={reading}
                  onBack={closeItem}
                  onNextUnread={nextUnread ? () => openItem(nextUnread) : undefined}
                />
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
