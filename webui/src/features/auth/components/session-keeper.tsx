'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { refreshSession } from '../actions/session';

const REFRESH_MS = 10 * 60 * 1000;

/**
 * Keeps a signed-in browser tab signed in by refreshing the access token every 10 minutes,
 * and again when the tab becomes visible after at least 10 minutes away.
 * When the session is no longer valid, sends the user to sign-in once. Renders nothing.
 */
export function SessionKeeper() {
  const router = useRouter();
  const lastRefreshRef = useRef(0);
  const inFlightRef = useRef(false);
  const expiredRef = useRef(false);

  useEffect(() => {
    lastRefreshRef.current = Date.now();

    async function refresh() {
      if (inFlightRef.current || expiredRef.current) return;
      inFlightRef.current = true;
      try {
        const result = await refreshSession();
        if (result.ok) {
          lastRefreshRef.current = Date.now();
        } else if (!expiredRef.current) {
          expiredRef.current = true;
          router.replace('/login?reason=expired');
        }
      } catch {
        // Network or server error: ignore it, the next tick retries.
      } finally {
        inFlightRef.current = false;
      }
    }

    const interval = window.setInterval(refresh, REFRESH_MS);

    function onVisibilityChange() {
      if (document.visibilityState !== 'visible') return;
      if (Date.now() - lastRefreshRef.current >= REFRESH_MS) void refresh();
    }
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [router]);

  return null;
}
