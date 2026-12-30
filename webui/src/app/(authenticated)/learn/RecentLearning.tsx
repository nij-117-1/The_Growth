"use client";

/**
 * "Pick up where you left off" on the Learn hub: the last few pages this user opened on this device.
 * Reads localStorage after hydration, so the server render and the first client render match.
 * Renders nothing when there is no history.
 */
import { useMemo, useSyncExternalStore } from "react";
import Link from "next/link";
import { ArrowRight, History } from "lucide-react";
import { readRecentRoutes, type RecentRoute } from "@/features/navigation/lib/recent-routes";

const KEY = "nav.recent-routes.v1";
/** The finder is one click from the hub, so it is not offered as "where you left off". */
const SKIP = new Set(["/learn/tools"]);

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

// `undefined` means "not read yet" (server render and hydration); `null` means "no history".
const getSnapshot = (): string | null => localStorage.getItem(KEY);
const getServerSnapshot = (): string | null | undefined => undefined;

export function RecentLearning() {
  const raw = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  // `raw` only keys the memo: readRecentRoutes() re-reads and validates the same value.
  const routes: RecentRoute[] = useMemo(
    () => (raw ? readRecentRoutes().filter((route) => !SKIP.has(route.href)).slice(0, 3) : []),
    [raw]
  );

  if (raw === undefined || routes.length === 0) return null;

  return (
    <section aria-labelledby="recent-learn-heading" className="space-y-3">
      <h2 id="recent-learn-heading" className="flex items-center gap-2 text-lg font-semibold">
        <History aria-hidden="true" className="h-4 w-4 text-muted-foreground" />
        Pick up where you left off
      </h2>
      <nav aria-label="Recently opened pages">
        <ul className="grid gap-2 sm:grid-cols-3">
          {routes.map((route) => (
            <li key={route.href}>
              <Link
                href={route.href}
                className="group flex min-h-11 items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3 transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="min-w-0 truncate font-medium">{route.title}</span>
                <ArrowRight
                  aria-hidden="true"
                  className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
                />
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </section>
  );
}
