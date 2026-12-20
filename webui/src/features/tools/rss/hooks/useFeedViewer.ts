// src/features/tools/rss/hooks/useFeedViewer.ts
/**
 * Client hook powering the RSS Viewer. Owns the active channel, category,
 * search, and time-range filters, fetches feed items from the fetch server
 * actions (all feeds or a single channel), and memoizes the filtered results.
 * Loading is derived (items empty + no error) so initial fetches show
 * skeletons without synchronously setting state inside effects.
 */
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  fetchAllFeedsAction,
  fetchFeedAction,
  refreshAllFeedsAction,
  refreshFeedAction,
} from "../actions/fetch";
import type { RssFeedConfig, RssFeedItem, RssFetchResult, RssTimeRange, RssViewerFilters } from "../types";
import { DEFAULT_FILTERS } from "../types";
import { errorMessage } from "./useRssFeeds";

const TIME_WINDOW_MS: Record<Exclude<RssTimeRange, "all">, number> = {
  "24h": 24 * 60 * 60 * 1000,
  "7d": 7 * 24 * 60 * 60 * 1000,
  "30d": 30 * 24 * 60 * 60 * 1000,
};

function matchesSearch(item: RssFeedItem, query: string): boolean {
  const q = query.toLowerCase();
  const haystack = [
    item.title,
    item.description,
    item.content,
    item.author,
    item.feedName,
    ...item.categories,
  ]
    .join(" ")
    .toLowerCase();
  return haystack.includes(q);
}

/** Milliseconds timestamp for a date string, or 0 when it cannot be read. */
function timeOf(value: string): number {
  const time = new Date(value).getTime();
  return Number.isNaN(time) ? 0 : time;
}

function withinWindow(item: RssFeedItem, timeRange: RssTimeRange, asOf: number): boolean {
  if (timeRange === "all" || !item.pubDate) return true;
  const published = new Date(item.pubDate).getTime();
  if (Number.isNaN(published)) return true;
  return asOf - published <= TIME_WINDOW_MS[timeRange];
}

export function useFeedViewer(feeds: RssFeedConfig[] | null) {
  const [filters, setFilters] = useState<RssViewerFilters>(DEFAULT_FILTERS);
  const [items, setItems] = useState<RssFeedItem[]>([]);
  // True once the current channel selection has returned (even with zero items).
  const [loaded, setLoaded] = useState(false);
  // Fetch time from the server; the time window is measured from it, so no
  // clock read happens during render.
  const [asOf, setAsOf] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const applyResult = useCallback((result: RssFetchResult) => {
    const fetched = Date.parse(result.fetchedAt);
    setAsOf(Number.isNaN(fetched) ? Date.now() : fetched);
    setItems(result.items);
    setLoaded(true);
  }, []);

  const setFilter = useCallback(
    <K extends keyof RssViewerFilters>(key: K, value: RssViewerFilters[K]) => {
      setFilters((prev) => ({ ...prev, [key]: value }));
      if (key === "feedId") {
        setItems([]);
        setLoaded(false);
        setError(null);
      }
    },
    []
  );

  useEffect(() => {
    if (!feeds || feeds.length === 0) return;
    let cancelled = false;
    const feedId = filters.feedId;
    const request = feedId === "all" ? fetchAllFeedsAction() : fetchFeedAction(feedId);
    request
      .then((result) => {
        if (!cancelled) applyResult(result);
      })
      .catch((cause) => {
        if (!cancelled) {
          const message = errorMessage(cause);
          setError(message);
          setLoaded(true);
          toast.error("Could not load feed items", { description: message });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [feeds, filters.feedId, applyResult]);

  const refreshAll = useCallback(async () => {
    setRefreshing(true);
    setError(null);
    try {
      // "All channels" must bypass the TTL cache too, or Refresh shows stale posts.
      const result =
        filters.feedId === "all" ? await refreshAllFeedsAction() : await refreshFeedAction(filters.feedId);
      applyResult(result);
      toast.success("Feeds refreshed");
    } catch (cause) {
      toast.error("Could not refresh feeds", { description: errorMessage(cause) });
    } finally {
      setRefreshing(false);
    }
  }, [filters.feedId, applyResult]);

  const availableCategories = useMemo(() => {
    const fromConfigs = new Set((feeds ?? []).map((feed) => feed.category));
    for (const item of items) {
      for (const category of item.categories) {
        if (category) fromConfigs.add(category);
      }
    }
    return Array.from(fromConfigs).sort((a, b) => a.localeCompare(b));
  }, [feeds, items]);

  const hasFeeds = (feeds?.length ?? 0) > 0;
  const visibleItems = useMemo(() => (hasFeeds ? items : []), [hasFeeds, items]);
  const loading = hasFeeds && !loaded && error === null;

  // Maps each feed id to its configured category, so the category filter can
  // match articles by the feed they came from as well as by item categories.
  const categoryByFeed = useMemo(
    () => new Map((feeds ?? []).map((feed) => [feed.id, feed.category])),
    [feeds]
  );

  const filteredItems = useMemo(() => {
    return visibleItems
      .filter((item) => withinWindow(item, filters.timeRange, asOf))
      .filter((item) => {
        if (filters.category === "all") return true;
        return (
          categoryByFeed.get(item.feedId) === filters.category || item.categories.includes(filters.category)
        );
      })
      .filter((item) => !filters.search.trim() || matchesSearch(item, filters.search.trim()))
      .sort((a, b) => timeOf(b.pubDate) - timeOf(a.pubDate));
  }, [visibleItems, filters.timeRange, filters.category, filters.search, asOf, categoryByFeed]);

  return {
    filters,
    setFilter,
    items: visibleItems,
    filteredItems,
    loading,
    refreshing,
    error,
    availableCategories,
    refreshAll,
  };
}
