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
    if (title) recordRoute(pathname, title);
  }, [pathname, title]);

  return null;
}
