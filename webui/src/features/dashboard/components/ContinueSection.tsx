// src/features/dashboard/components/ContinueSection.tsx
/**
 * "Continue where you left off": the last pages this user opened on this device.
 * Reads localStorage after mount; renders nothing until there is history.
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

const getSnapshot = () => localStorage.getItem(KEY) ?? "";
const getServerSnapshot = () => "";

export function ContinueSection() {
  const raw = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  // `raw` only keys the memo: readRecentRoutes() re-reads and validates the same value.
  const routes: RecentRoute[] = useMemo(() => (raw ? readRecentRoutes() : []), [raw]);

  if (routes.length === 0) return null;

  return (
    <section aria-labelledby="continue-heading">
      <h2 id="continue-heading" className="mb-3 flex items-center gap-2 text-lg font-semibold">
        <History className="size-5 text-muted-foreground" aria-hidden="true" />
        Continue where you left off
      </h2>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4 2xl:grid-cols-6">
        {routes.slice(0, 6).map((route, index) => (
          <li key={route.href} className="min-w-0">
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
