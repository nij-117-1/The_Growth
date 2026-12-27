import type { Metadata } from "next";
import Link from "next/link";
import { ScrollText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ClassicSummary } from "@/features/activity-log/components/ClassicSummary";
import { Calendar, Timeline, type Filter } from "@/features/activity-log/components/History";
import { QuestSummary, type Quest } from "@/features/activity-log/components/QuestSummary";
import { ViewSwitch } from "@/features/activity-log/components/ViewSwitch";
import { calendar, summarize } from "@/features/activity-log/lib/entries";
import { readActivity, readQuestSettings } from "@/features/activity-log/lib/store";
import { score } from "@/features/activity-log/lib/xp";
import { AREAS, SOURCE_LABELS, type SourceId } from "@/features/activity-log/types";
import { PageHeader } from "@/features/common/components/page-header";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { loadToday } from "@/features/today/lib/data";
import { buildToday } from "@/features/today/lib/today";
import { dateKey } from "@/features/tools/tasks/lib/dates";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Activity log | My Growth",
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
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <SetPageTitle title="" />
      <PageHeader
        icon={ScrollText}
        title={view === "quest" ? "Quest log" : "Activity log"}
        description="What you have completed, across all your skills, so you see the whole picture. Private to your account."
        actions={<ViewSwitch current={view} />}
      />
      {log === null ? (
        <p role="alert" className="rounded-xl border border-destructive/40 p-4 text-sm text-destructive">
          Your activity log could not be loaded. Nothing was changed. Reload to try again.
        </p>
      ) : (
        <>
          {view === "quest" ? (
            <QuestSummary result={score(log)} quests={await loadQuests(username, now)} />
          ) : (
            <ClassicSummary summary={summarize(log, today)} />
          )}
          {log.length === 0 ? (
            <section className="space-y-3 rounded-xl border border-dashed border-border p-6 text-center">
              <h2 className="font-semibold">Nothing logged yet</h2>
              <p className="text-sm text-muted-foreground">
                For example, ticking off a task on today&apos;s list adds a line here and updates your totals. Earlier work is not shown.
              </p>
              <Button asChild variant="outline" className="h-11">
                <Link href="/dashboard">See today&apos;s list</Link>
              </Button>
            </section>
          ) : (
            <>
              <Calendar days={calendar(log, today)} />
              <Timeline entries={log.filter((entry) => (!filter.source || entry.source === filter.source) && (!filter.area || entry.area === filter.area)).reverse()} filter={filter} />
            </>
          )}
        </>
      )}
    </div>
  );
}
