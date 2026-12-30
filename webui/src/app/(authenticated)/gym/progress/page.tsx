import type { Metadata } from "next";
import Link from "next/link";
import { TrendingUp } from "lucide-react";
import { EmptyState } from "@/features/common/components/states";
import { Button } from "@/components/ui/button";
import { ConfirmButton } from "@/features/gym/progress/components/ConfirmButton";
import { clearResultsAction } from "@/features/gym/progress/actions";
import { describe, shareRight, trends, type Period, type ResultArea } from "@/features/gym/progress/lib/results";
import { readResults } from "@/features/gym/progress/lib/store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My progress | Mind Gym" };

const AREA_NAMES: Record<ResultArea, string> = { think: "Thinking drills", maths: "Maths", memory: "Memory", ideas: "Ideas", focus: "Focus" };
const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });

/** One period as words, with a bar when it is a share of right answers. */
function PeriodRow({ label, area, period }: { label: string; area: ResultArea; period: Period }) {
  const share = shareRight(area, period);
  return (
    <div className="space-y-1">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
        <span className="font-medium">{label}</span>
        <span className="text-muted-foreground">{describe(area, period) ?? "no sessions"}</span>
      </div>
      {share !== null && (
        <div className="h-2 overflow-hidden rounded-full bg-muted" aria-hidden="true">
          <div className="h-full rounded-full bg-primary motion-safe:transition-[width]" style={{ width: `${share}%` }} />
        </div>
      )}
    </div>
  );
}

// Adopted design (design-lab, 2026-12-30). Differs on purpose: each trend shows its two periods as bars beside the words, the empty state gives a real example and a button, and the page ends with a next step.
export default async function ProgressPage() {
  const { username } = await validateIdentity();
  const list = trends(await readResults(username), new Date());

  return (
    <>
      <SetPageTitle title="" />
      <div className="mx-auto w-full max-w-5xl space-y-4">
        <header className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">My progress</h1>
          <p className="text-sm text-muted-foreground">
            The last 4 weeks beside the 4 before. These are practice counts, not a score of you. Harder levels can lower the share right.
          </p>
        </header>
        {list.length === 0 ? (
          <EmptyState
            icon={TrendingUp}
            title="Nothing to compare yet"
            action={
              <Button asChild className="h-11">
                <Link href="/think/daily">Open the Daily Mix</Link>
              </Button>
            }
          >
            Finish one drill, for example the Daily Mix: 6 of 8 right. It then shows here as a bar, with its date, and it is compared with the 4 weeks before.
          </EmptyState>
        ) : (
          <>
            <ul className="grid gap-3 lg:grid-cols-2">
              {list.map((trend) => (
                <li key={`${trend.area}|${trend.activity}`} className="min-w-0 space-y-3 rounded-xl border bg-card p-4">
                  <h2 className="font-semibold break-words">
                    {trend.activity} <span className="text-xs font-normal text-muted-foreground">{AREA_NAMES[trend.area]}</span>
                  </h2>
                  <div className="space-y-3">
                    <PeriodRow label="Last 4 weeks" area={trend.area} period={trend.now} />
                    <PeriodRow label="4 weeks before" area={trend.area} period={trend.before} />
                  </div>
                  <details>
                    <summary className="flex min-h-11 cursor-pointer items-center text-sm sm:min-h-6">Latest sessions</summary>
                    <ul className="space-y-1 text-sm text-muted-foreground">
                      {trend.latest.map((item) => (
                        <li key={item.key}>
                          {day.format(new Date(item.at))}:{" "}
                          {trend.area === "ideas"
                            ? `${item.correct} ideas${item.total ? `, ${item.total} kinds` : ""}`
                            : trend.area === "focus"
                              ? `${item.correct} minutes, ${item.total} distractions`
                              : `${item.correct} of ${item.total} right`}
                        </li>
                      ))}
                    </ul>
                  </details>
                </li>
              ))}
            </ul>
            <div className="flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
              <Button asChild variant="outline" className="h-11 sm:h-9">
                <Link href="/gym">Do today’s exercise</Link>
              </Button>
              <ConfirmButton label="Delete progress history" confirm="Tap again to delete all progress history" action={clearResultsAction} />
            </div>
          </>
        )}
      </div>
    </>
  );
}
