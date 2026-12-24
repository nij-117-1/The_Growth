// src/features/dashboard/components/ContinueSection.tsx
/**
 * "Continue where you left off": the last pages this user opened on this device.
 * Reads localStorage after mount. Until the client knows the history, it reserves one row
 * of space, so users with history do not see the content below jump. Users with no
 * history see the section disappear once the client has read it.
 */
"use client";

import { useMemo, useSyncExternalStore } from "react";
import Link from "next/link";
import { ArrowRight, History } from "lucide-react";
import { readRecentRoutes, type RecentRoute } from "@/features/navigation/lib/recent-routes";

const KEY = "nav.recent-routes.v1";

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

// `undefined` means "not read yet" (server render and hydration); `null` means "no history".
const getSnapshot = (): string | null => localStorage.getItem(KEY);
const getServerSnapshot = (): string | null | undefined => undefined;

export function ContinueSection() {
  const raw = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  // `raw` only keys the memo: readRecentRoutes() re-reads and validates the same value.
  const routes: RecentRoute[] = useMemo(() => (raw ? readRecentRoutes() : []), [raw]);

  if (raw === undefined) {
    // Same height as the heading (28px + 12px margin) plus one row of tiles (56px).
    return (
      <div aria-hidden="true" className="animate-pulse motion-reduce:animate-none">
        <div className="mb-3 h-7 w-56 max-w-full rounded bg-muted" />
        <div className="h-14 rounded-xl bg-muted" />
      </div>
    );
  }

  if (routes.length === 0) return null;

  return (
    <section aria-labelledby="continue-heading">
      <h2 id="continue-heading" className="mb-3 flex items-center gap-2 text-lg font-semibold">
        <History className="size-5 text-muted-foreground" aria-hidden="true" />
        Continue where you left off
      </h2>
      {/* Phones swipe one row, so the history does not push the rest of the page down.
          The negative margin matches the layout's px-4, so tiles scroll to the screen edge. */}
      <ul className="-mx-4 flex snap-x scroll-px-4 gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-3 sm:overflow-visible sm:p-0 lg:grid-cols-4 2xl:grid-cols-6">
        {routes.slice(0, 6).map((route, index) => (
          <li key={route.href} className="min-w-0 max-sm:w-44 max-sm:shrink-0 max-sm:snap-start">
            <Link
              href={route.href}
              className="group flex h-full min-h-14 items-center justify-between gap-2 rounded-xl border border-border bg-card px-3 py-2 outline-none transition-colors hover:border-primary/40 hover:bg-accent/40 focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 break-words text-sm font-medium leading-snug">{route.title}</span>
                {index === 0 && <span className="block truncate text-xs text-muted-foreground">Last opened</span>}
              </span>
              <ArrowRight
                className="size-4 shrink-0 text-primary transition-transform motion-reduce:transition-none group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
