"use client";

/** Switches between the dashboard modes and remembers the choice on this device. */
import Link from "next/link";
import { cn } from "@/lib/utils";
import { DASHBOARD_VIEW_COOKIE, type DashboardView } from "../lib/view";

const OPTIONS: { view: DashboardView; label: string }[] = [
  { view: "focus", label: "Focus" },
  { view: "overview", label: "Overview" },
  { view: "skill", label: "By skill" },
];

function remember(view: DashboardView) {
  document.cookie = `${DASHBOARD_VIEW_COOKIE}=${view}; path=/; max-age=31536000; samesite=lax`;
}

export function ViewToggle({ current }: { current: DashboardView }) {
  return (
    <nav aria-label="Dashboard view" className="flex justify-end">
      <ul className="inline-flex gap-1 rounded-xl border border-border bg-muted p-1 max-sm:w-full">
        {OPTIONS.map((option) => (
          <li key={option.view} className="max-sm:flex-1">
            <Link
              href={`/dashboard?view=${option.view}`}
              onClick={() => remember(option.view)}
              aria-current={current === option.view ? "page" : undefined}
              className={cn(
                "flex min-h-11 min-w-28 items-center justify-center rounded-lg px-4 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-9 sm:pointer-coarse:min-h-11",
                current === option.view ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {option.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
