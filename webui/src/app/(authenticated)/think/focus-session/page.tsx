import type { Metadata } from "next";
import Link from "next/link";
import { Info } from "lucide-react";
import { deleteFocusAction } from "@/features/gym/focus/actions";
import { FocusTimer } from "@/features/gym/focus/components/FocusTimer";
import { FocusWeek } from "@/features/gym/focus/components/FocusWeek";
import { WENT_LABELS } from "@/features/gym/focus/lib/focus";
import { readFocus } from "@/features/gym/focus/lib/store";
import { recentTasks, weekSummary } from "@/features/gym/focus/lib/summary";
import { ConfirmButton } from "@/features/gym/progress/components/ConfirmButton";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Focus session | Mind Gym" };

const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });

export default async function FocusPage() {
  const { username } = await validateIdentity();
  const all = await readFocus(username);
  const sessions = all.slice(0, 10);
  // The clock is read here, on the server, and passed down, so server and client markup match.
  const asOf = Date.now();
  const week = weekSummary(all, asOf);
  return (
    <>
      <SetPageTitle title="" />
      <div className="mx-auto w-full max-w-5xl space-y-4">
        <nav aria-label="Back" className="text-sm">
          <Link href="/think" className="inline-flex min-h-11 items-center text-muted-foreground underline-offset-4 hover:underline sm:min-h-6">
            ← Think
          </Link>
        </nav>
        {/* One title; the purpose line sits behind the info button (docs/v3.2 design_standard.md, section 6). */}
        <header className="space-y-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <h1 className="text-2xl font-bold tracking-tight">Focus session</h1>
            <details className="group">
              <summary
                aria-label="About Focus session"
                className="inline-flex size-11 cursor-pointer list-none items-center justify-center rounded-md text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none lg:size-9 [&::-webkit-details-marker]:hidden"
              >
                <Info className="size-4" aria-hidden />
              </summary>
              <p className="max-w-3xl pt-1 text-sm text-muted-foreground">One task, one stretch of time.</p>
            </details>
          </div>
        </header>
        <p className="text-xs text-muted-foreground">Shared across all your skills on purpose. Focus time is not tied to one subject.</p>
        <FocusWeek week={week} />
        <div className="grid min-w-0 grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <FocusTimer recent={recentTasks(all)} />
          <section aria-labelledby="focus-past" className="space-y-2">
            <h2 id="focus-past" className="font-semibold">Recent sessions</h2>
            {sessions.length === 0 ? (
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">Your saved sessions will be listed here, newest first.</p>
                <div className="rounded-xl border border-dashed p-3 text-sm text-muted-foreground">
                  <p className="font-medium text-foreground">Read chapter 3</p>
                  <p>Example only · 25 min · 2 distractions · Went well</p>
                </div>
              </div>
            ) : (
              <ul className="space-y-2">
                {sessions.map((s) => (
                  <li key={s.id} className="rounded-xl border bg-card p-3 text-sm">
                    <p className="font-medium break-words">{s.task}</p>
                    <p className="text-muted-foreground">
                      {day.format(new Date(s.at))} · {s.minutes} min · {s.distractions} distractions · {WENT_LABELS[s.went]}
                    </p>
                    <ConfirmButton label="Delete" confirm="Tap again to delete this session" action={deleteFocusAction.bind(null, s.id)} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
