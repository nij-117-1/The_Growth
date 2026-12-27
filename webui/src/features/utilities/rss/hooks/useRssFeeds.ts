// src/features/utilities/rss/hooks/useRssFeeds.ts
/**
 * Client hook that owns the feed provider list and all CRUD mutations.
 * Loads feeds from the listFeedsAction server action, exposes typed
 * create/update/delete callbacks with per-feed busy state and sonner toasts,
 * and returns the loaded configs for the Manager and Viewer pages.
 */
"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  createFeedAction,
  deleteFeedAction,
  listFeedsAction,
  updateFeedAction,
} from "../actions/feeds";
import type { RssActionResult, RssFeedConfig, RssFeedInput } from "../types";

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Something went wrong.";
}

/** Returns the data of an action result, or throws its message on the client. */
export async function unwrap<T>(request: Promise<RssActionResult<T>>): Promise<T> {
  const result = await request;
  if (!result.ok) throw new Error(result.error);
  return result.data;
}

export function useRssFeeds() {
  const [feeds, setFeeds] = useState<RssFeedConfig[] | null>(null);
  const [loading, setLoading] = useState(true);
  // Set when the list cannot be read, so pages show an error instead of "no feeds".
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    unwrap(listFeedsAction())
      .then((data) => {
        if (!cancelled) {
          setFeeds(data);
          setError(null);
        }
      })
      .catch((error) => {
        if (!cancelled) {
          setError(errorMessage(error));
          toast.error("Failed to load feeds", { description: errorMessage(error) });
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  /** Returns the error message to show in the form, or null on success. */
  const createFeed = useCallback(async (input: RssFeedInput) => {
    setBusyId("new");
    try {
      const created = await unwrap(createFeedAction(input));
      setFeeds((prev) => [...(prev ?? []), created]);
      toast.success("Feed added", { description: `"${created.name}" is ready.` });
      return null;
    } catch (error) {
      return errorMessage(error);
    } finally {
      setBusyId(null);
    }
  }, []);

  const updateFeed = useCallback(async (id: string, input: Partial<RssFeedInput>) => {
    setBusyId(id);
    try {
      const updated = await unwrap(updateFeedAction(id, input));
      setFeeds((prev) => (prev ?? []).map((feed) => (feed.id === id ? updated : feed)));
      toast.success("Feed updated", { description: `"${updated.name}" saved.` });
      return null;
    } catch (error) {
      toast.error("Could not update feed", { description: errorMessage(error) });
      return errorMessage(error);
    } finally {
      setBusyId(null);
    }
  }, []);

  const deleteFeed = useCallback(async (id: string) => {
    setBusyId(id);
    try {
      await unwrap(deleteFeedAction(id));
      setFeeds((prev) => (prev ?? []).filter((feed) => feed.id !== id));
      toast.success("Feed removed");
    } catch (error) {
      toast.error("Could not delete feed", { description: errorMessage(error) });
    } finally {
      setBusyId(null);
    }
  }, []);

  return { feeds, loading, error, busyId, createFeed, updateFeed, deleteFeed };
}
