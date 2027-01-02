// src/features/navigation/components/Breadcrumbs.tsx
/**
 * Trail for detail pages, meaning pages below a sidebar entry (a roadmap, an agent, a quiz).
 * Pages that have their own sidebar entry show nothing: the marked entry already says where
 * the user is. Each shell renders this at the top of its content column.
 */
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { locatePage } from "../lib/category-nav";
import { usePageTitle } from "./page-title-context";

/** Last crumb for a URL segment the page title does not cover. */
const LAST_SEGMENT_LABELS: Record<string, string> = {
  new: "New",
  build: "Build with AI",
  sets: "Saved sets",
};

const LINK = "inline-flex min-h-6 items-center rounded-sm underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:min-h-11 pointer-coarse:min-w-11";

/** Logic Games has its own title and mode switch at the top, so the trail is not shown there. */
const OWN_HEADER_PATHS = ["/think/logic", "/think/puzzle", "/think/riddle", "/think/guess-game", "/think/detective", "/think/deduction", "/think/cross-examine", "/think/maths", "/think/coach", "/think/codes", "/think/simulator", "/think/foresight-trainer", "/think/battleground", "/communicate/everyday-talk", "/communicate/real-situations", "/communicate/executive-eq", "/communicate/flattery-trainer", "/communicate/hard-talk", "/communicate/extempore", "/communicate/clarity-trainer", "/communicate/joke-coach", "/linguistic/today", "/linguistic/word-of-the-day", "/linguistic/sentence-of-the-day", "/linguistic/everyday", "/linguistic/patterns", "/linguistic/sounds", "/linguistic/numbers", "/linguistic/overheard", "/linguistic/language-tester", "/create/studio", "/create/idea-gym", "/create/mixer", "/learn/tasks", "/learn/how-to-be-1-percent", "/learn/pareto-topics", "/learn/topic-of-the-day", "/learn/key-points", "/learn/course-builder", "/learn/trends", "/learn/arxiv", "/remember/memory-quiz", "/remember/memory-questions", "/remember/memory-helper", "/remember/memory/palace", "/test-yourself/solve-mcq", "/general/charts", "/general/vision", "/general/text-to-speech", "/personal/feel/stress", "/personal/feel/pause", "/personal/feel/wait", "/personal/feel/bounce-back", "/personal/feel/check-in", "/personal/feel/patterns", "/personal/body/sleep", "/personal/body/timer", "/path/recovery", "/personal/nutrition", "/personal/ingredients", "/personal/recipe-finder", "/money/practice", "/personal/calculators", "/personal/budget", "/tasks/daily-schedule", "/tasks/reminders", "/tasks/counters", "/tasks/promise-land", "/path/coach", "/personal/review", "/work/career/cv", "/work/career/choose", "/path/known"];

export function Breadcrumbs() {
  const pathname = usePathname();
  const { title } = usePageTitle();
  if (OWN_HEADER_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`))) return null;
  // Admin-only entries are only matched on admin URLs, which the server already guards.
  const { area, item } = locatePage(pathname, true);
  if (!area || !item || pathname === item.href) return null;

  const segment = pathname.slice(pathname.lastIndexOf("/") + 1);
  const last = LAST_SEGMENT_LABELS[segment] ?? "Details";
  const current = title && title !== item.label ? title : last;

  return (
    <nav aria-label="Breadcrumb" className="mb-3 text-sm text-muted-foreground">
      <ol className="flex min-w-0 flex-wrap items-center gap-x-1.5">
        {area.href !== item.href && (
          <li className="flex items-center gap-1.5">
            <Link href={area.href} className={LINK}>
              {area.label}
            </Link>
            <ChevronRight className="size-3.5" aria-hidden="true" />
          </li>
        )}
        <li className="flex items-center gap-1.5">
          <Link href={item.href} className={LINK}>
            {item.label}
          </Link>
          <ChevronRight className="size-3.5" aria-hidden="true" />
        </li>
        <li aria-current="page" className="min-w-0 max-w-full truncate font-medium text-foreground">
          {current}
        </li>
      </ol>
    </nav>
  );
}
