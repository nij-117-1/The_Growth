import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { MyActivityFrame } from "@/features/personal/my-activity/components/MyActivityFrame";
import { ClassicSummary } from "@/features/activity-log/components/ClassicSummary";
import { Calendar, Timeline, type Filter } from "@/features/activity-log/components/History";
import { QuestSummary, type Quest } from "@/features/activity-log/components/QuestSummary";
import { ViewSwitch } from "@/features/activity-log/components/ViewSwitch";
import { calendar, newestFirst, previousWeek, summarize } from "@/features/activity-log/lib/entries";
import { readActivity, readQuestSettings } from "@/features/activity-log/lib/store";
import { score } from "@/features/activity-log/lib/xp";
import { AREAS, SOURCE_LABELS, type SourceId } from "@/features/activity-log/types";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { loadToday } from "@/features/today/lib/data";
import { buildToday } from "@/features/today/lib/today";
import { dateKey } from "@/features/tools/tasks/lib/dates";

// Adopted design (design-lab, 2026-12-30). Differs on purpose: the summary is one panel beside effort by area with the
// week before and a next action, the timeline is grouped by day newest first, and the empty state shows a labelled example.
export const dynamic = "force-dynamic";

const DESCRIPTION = "What you have completed, across all your skills, so you see the whole picture. Private to your account.";

export const metadata: Metadata = {
  title: "Activity log | My Activity",
  description: "What you have completed, as a plain overview or as quests.",
};

async function loadQuests(username: string, now: Date): Promise<Quest[] | null> {
  try {
    const { signals } = await loadToday(username, now);
    return buildToday(signals)
      .items.filter((item) => item.status === "todo")
      .slice(0, 3);
  } catch (error) {
    console.error("[activity-log] Could not load quests:", error);
    return null;
  }
}

export default async function ActivityLogPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [{ username }, query] = await Promise.all([validateIdentity(), searchParams]);
  const now = new Date();
  const today = dateKey(now);
  const [log, settings] = await Promise.all([
    readActivity(username).catch((error) => {
      console.error("[activity-log] Could not read:", error);
      return null;
    }),
    readQuestSettings(username),
  ]);
  const view = settings.system ? "quest" : "classic";
  const filter: Filter = {
    source: (Object.keys(SOURCE_LABELS) as SourceId[]).find((id) => id === query.source) ?? null,
    area: AREAS.find((area) => area === query.area) ?? null,
  };

  return (
    <MyActivityFrame mode="log" description={DESCRIPTION}>
      <SetPageTitle title="My Activity" />
      <div className="flex flex-wrap items-center justify-end gap-2">
        <ViewSwitch current={view} />
      </div>
      <div className="mt-6 space-y-6">
      {log === null ? (
        <p role="alert" className="rounded-xl border border-destructive/40 p-4 text-sm text-destructive">
          Your activity log could not be loaded. Nothing was changed. Reload to try again.
        </p>
      ) : (
        <>
          {view === "quest" ? (
            <QuestSummary result={score(log)} quests={await loadQuests(username, now)} />
          ) : (
            <ClassicSummary summary={summarize(log, today)} weekBefore={previousWeek(log, today)} />
          )}
          {log.length === 0 ? (
            <section aria-labelledby="log-empty" className="space-y-4 rounded-xl border border-dashed border-border p-4 sm:p-6">
              <div className="space-y-2 text-center">
                <h2 id="log-empty" className="font-semibold">
                  Nothing logged yet
                </h2>
                <p className="mx-auto max-w-prose text-sm text-muted-foreground">
                  Ticking off a task on today&apos;s list adds a line here and updates your totals. Work from before this log started is not shown.
                </p>
              </div>
              <div className="mx-auto max-w-md rounded-xl border border-dashed border-border bg-card p-3">
                <p className="text-xs text-muted-foreground">Example, not your data</p>
                <p className="mt-1 flex flex-wrap items-baseline justify-between gap-x-4 font-medium">
                  Water the plants
                  <span className="text-sm font-normal text-muted-foreground">Tasks · Life and work</span>
                </p>
              </div>
              <div className="text-center">
                <Button asChild variant="outline" className="h-11">
                  <Link href="/dashboard">See today&apos;s list</Link>
                </Button>
              </div>
            </section>
          ) : (
            <>
              <Calendar days={calendar(log, today)} />
              <Timeline entries={newestFirst(log).filter((entry) => (!filter.source || entry.source === filter.source) && (!filter.area || entry.area === filter.area))} filter={filter} />
            </>
          )}
        </>
      )}
      </div>
    </MyActivityFrame>
  );
}
