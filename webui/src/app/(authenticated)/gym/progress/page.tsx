import type { Metadata } from "next";
import Link from "next/link";
import { ConfirmButton } from "@/features/gym/progress/components/ConfirmButton";
import { clearResultsAction } from "@/features/gym/progress/actions";
import { describe, trends, type ResultArea } from "@/features/gym/progress/lib/results";
import { readResults } from "@/features/gym/progress/lib/store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My progress | Mind Gym" };

const AREA_NAMES: Record<ResultArea, string> = { think: "Thinking drills", maths: "Maths", memory: "Memory", ideas: "Ideas", focus: "Focus" };
const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });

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
          <p className="rounded-xl border bg-card p-4 text-sm">
            Nothing to compare yet. Finish a drill, for example the{" "}
            <Link href="/gym/think/daily" className="inline-flex min-h-11 items-center font-medium underline underline-offset-4 sm:min-h-6">
              Daily Mix
            </Link>
            , and it shows here with its date.
          </p>
        ) : (
          <>
            <ul className="grid gap-3 lg:grid-cols-2">
              {list.map((trend) => (
                <li key={`${trend.area}|${trend.activity}`} className="min-w-0 space-y-2 rounded-xl border bg-card p-4">
                  <h2 className="font-semibold break-words">
                    {trend.activity} <span className="text-xs font-normal text-muted-foreground">{AREA_NAMES[trend.area]}</span>
                  </h2>
                  <dl className="space-y-1 text-sm">
                    <div>
                      <dt className="inline font-medium">Last 4 weeks: </dt>
                      <dd className="inline text-muted-foreground">{describe(trend.area, trend.now) ?? "no sessions"}</dd>
                    </div>
                    <div>
                      <dt className="inline font-medium">4 weeks before: </dt>
                      <dd className="inline text-muted-foreground">{describe(trend.area, trend.before) ?? "no sessions"}</dd>
                    </div>
                  </dl>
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
            <ConfirmButton label="Delete progress history" confirm="Tap again to delete all progress history" action={clearResultsAction} />
          </>
        )}
      </div>
    </>
  );
}
