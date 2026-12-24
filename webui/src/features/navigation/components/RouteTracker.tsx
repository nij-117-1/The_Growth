// src/features/navigation/components/RouteTracker.tsx
/**
 * Renders nothing. Records the current page (path + title) so the dashboard
 * can offer "Continue where you left off".
 */
"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { usePageTitle } from "./page-title-context";
import { recordRoute } from "../lib/recent-routes";

export function RouteTracker() {
  const pathname = usePathname();
  const { title } = usePageTitle();

  useEffect(() => {
    // The title is set by the page after navigation; record once it matches a real page.
    // The short delay drops the previous page's title, which is cleared just after the path changes.
    if (!title) return;
    const timer = setTimeout(() => recordRoute(pathname, title), 200);
    return () => clearTimeout(timer);
  }, [pathname, title]);

  return null;
}
