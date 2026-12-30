// src/features/utilities/rss/hooks/useReadState.ts
/**
 * Client hook for read tracking. Loads this user's read article keys once,
 * then marks articles read at once on screen and saves them in the background
 * with keepalive, so a save still goes out if the person leaves the page right
 * away. If loading fails the viewer still works; articles just show as unread.
 */
"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { listReadKeysAction } from "../actions/read";
import { errorMessage, unwrap } from "./useRssFeeds";

const READ_ENDPOINT = "/general/rss/read";
/** Keys per request. Keeps each keepalive body well under the browser's 64 KB limit. */
const SAVE_CHUNK = 100;

async function saveReadKeys(keys: string[]): Promise<void> {
  for (let start = 0; start < keys.length; start += SAVE_CHUNK) {
    const response = await fetch(READ_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ keys: keys.slice(start, start + SAVE_CHUNK) }),
      keepalive: true,
      credentials: "same-origin",
    });
    if (response.redirected) throw new Error("Your session ended. Sign in again to keep your reading.");
    if (!response.ok) throw new Error("The server did not save the articles.");
  }
}

export function useReadState() {
  const [readKeys, setReadKeys] = useState<Set<string>>(() => new Set());
  // False until the saved list has loaded, so counts are not shown too early.
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    unwrap(listReadKeysAction())
      .then((keys) => {
        // Merge, so an article marked before the load finished stays read.
        if (!cancelled) setReadKeys((prev) => new Set([...keys, ...prev]));
      })
      .catch((error) => {
        if (!cancelled) toast.error("Could not load read articles", { description: errorMessage(error) });
      })
      .finally(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const markRead = useCallback((keys: string[]) => {
    if (keys.length === 0) return;
    setReadKeys((prev) => {
      const next = new Set(prev);
      for (const key of keys) next.add(key);
      return next;
    });
    saveReadKeys(keys).catch((error: unknown) => {
      toast.error("Could not save read articles", { description: errorMessage(error) });
    });
  }, []);

  return { readKeys, ready, markRead };
}
