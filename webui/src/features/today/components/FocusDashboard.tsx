/**
 * The Focus dashboard: "what should I do today?". The shared goal, one primary button and a
 * short list. Server component; desktop first, one column on phones.
 */
import Link from "next/link";
import { ArrowRight, Check, Circle, CircleHelp, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusWindow } from "@/features/activity-log/components/StatusWindow";
import { readActivity, readQuestSettings } from "@/features/activity-log/lib/store";
import { score } from "@/features/activity-log/lib/xp";
import { AssistantBox } from "@/features/assistant/components/AssistantBox";
import { readAnnouncement } from "@/features/announcement/store";
import { hasAdminRole } from "@/features/auth/lib/policy";
import { findUserByUsername } from "@/features/auth/lib/user-store";
import { DashboardNotices } from "@/features/dashboard/components/DashboardNotices";
import { HowNow } from "@/features/gym/feel/components/HowNow";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { loadToday } from "../lib/data";
import { buildToday, type TodayItem } from "../lib/today";

const CARD = "rounded-2xl border border-border bg-card p-4 sm:p-5";
const LINK =
  "inline-flex min-h-11 items-center rounded-md font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring";
const STATUS: Record<TodayItem["status"], { icon: typeof Check; label: string; tone: string }> = {
  todo: { icon: Circle, label: "To do", tone: "text-primary" },
  done: { icon: Check, label: "Done", tone: "text-muted-foreground" },
  info: { icon: Info, label: "For information", tone: "text-muted-foreground" },
  unknown: { icon: CircleHelp, label: "Unknown", tone: "text-destructive" },
};

export async function FocusDashboard({ denied }: { denied: boolean }) {
  const identity = await validateIdentity();
  const [{ signals, goal, week }, announcement, account] = await Promise.all([
    loadToday(identity.username, new Date()),
    readAnnouncement(),
    identity.authSource === "local" ? findUserByUsername(identity.username) : undefined,
  ]);
  const { items, next } = buildToday(signals);
  const quest = (await readQuestSettings(identity.username)).system;
  const status = quest
    ? await readActivity(identity.username).then(score, (error) => {
        console.error("[activity-log] Could not read:", error);
        return null;
      })
    : null;
  const needsGoal = goal !== null && goal.value === null;
  const hasUnknown = items.some((item) => item.status === "unknown");

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4">
      <SetPageTitle title="" />
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Today</h1>
        <p className="break-words text-muted-foreground">
          Welcome back, <span className="font-medium text-foreground">{identity.username}</span>.
        </p>
      </header>

      <DashboardNotices
        denied={denied && !hasAdminRole(identity.groups)}
        mustChangePassword={Boolean(account?.mustChangePassword)}
        announcement={announcement?.markdown ?? null}
      />

      {quest && <StatusWindow name={identity.username} result={status} />}

      {goal === null && (
        <p role="alert" className="text-sm text-destructive">
          Your goal could not be loaded. Nothing was lost or changed.
        </p>
      )}
      {goal?.value && (
        <section aria-labelledby="focus-goal" className={`${CARD} flex flex-wrap items-center justify-between gap-x-4 gap-y-1`}>
          <div className="min-w-0">
            <h2 id="focus-goal" className="text-sm text-muted-foreground">Your goal</h2>
            <p className="break-words text-lg font-semibold">{goal.value.goal}</p>
            {(goal.value.minutesPerDay !== null || goal.value.subjectName) && (
              <p className="break-words text-sm text-muted-foreground">
                {[goal.value.minutesPerDay !== null && `${goal.value.minutesPerDay} minutes a day`, goal.value.subjectName && `Studying ${goal.value.subjectName}`]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            )}
          </div>
          <Link href="/start" className={LINK}>Change goal</Link>
        </section>
      )}
      {needsGoal && (
        <section aria-labelledby="focus-set-goal" className={`${CARD} flex flex-wrap items-center justify-between gap-3`}>
          <div className="min-w-0">
            <h2 id="focus-set-goal" className="text-lg font-semibold">What do you want to become?</h2>
            <p className="text-sm text-muted-foreground">Say it once. It takes about two minutes and shapes your path and tools.</p>
          </div>
          <Button asChild size="lg" className="min-h-11 max-sm:w-full">
            <Link href="/start">Set my goal</Link>
          </Button>
        </section>
      )}

      <HowNow />

      <section aria-labelledby="focus-ask" className={`${CARD} space-y-2`}>
        <h2 id="focus-ask" className="text-lg font-semibold">What do you want to do?</h2>
        <AssistantBox />
      </section>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-4">
          <section aria-labelledby="focus-next" className={`${CARD} space-y-3`}>
            <h2 id="focus-next" className="text-sm text-muted-foreground">Next step</h2>
            {next ? (
              <>
                <div>
                  <p className="break-words text-xl font-semibold">{next.title}</p>
                  <p className="text-sm text-muted-foreground">{next.reason}</p>
                </div>
                {/* While there is no goal, setting it is the primary action. */}
                <Button asChild size="lg" variant={needsGoal ? "outline" : "default"} className="min-h-11 max-sm:w-full">
                  <Link href={next.href}>
                    {next.action}
                    <ArrowRight aria-hidden="true" />
                  </Link>
                </Button>
              </>
            ) : (
              <p role="status" className="font-medium">
                {hasUnknown ? "Some of today's items could not be loaded. Reload the page to check again." : "All clear for today."}
              </p>
            )}
          </section>

          <section aria-labelledby="focus-list" className={CARD}>
            <h2 id="focus-list" className="mb-2 text-lg font-semibold">{quest ? "Daily quests" : "Today's list"}</h2>
            {items.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Nothing is scheduled. Add a habit or a task, for example &ldquo;Read 10 pages&rdquo;, and it shows here.{" "}
                <Link href="/tasks" className={LINK}>Open Tasks</Link>
              </p>
            ) : (
              <ul className="divide-y divide-border">
                {items.map((item) => {
                  const status = STATUS[item.status];
                  return (
                    <li key={item.id}>
                      <Link
                        href={item.href}
                        className="flex min-h-14 items-center gap-3 rounded-lg px-1 py-2 outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                      >
                        <status.icon className={`size-5 shrink-0 ${status.tone}`} aria-hidden="true" />
                        <span className="min-w-0 flex-1">
                          <span className="block font-medium">{item.title}</span>
                          <span className="block text-sm text-muted-foreground">
                            <span className="sr-only">{status.label}: </span>
                            {item.detail}
                          </span>
                        </span>
                        <ArrowRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        <section aria-labelledby="focus-week" className={`${CARD} min-w-0 space-y-1`}>
          <h2 id="focus-week" className="font-semibold">This week</h2>
          <p className="text-sm text-muted-foreground">{week}</p>
          <Link href="/growth" className={LINK}>See My Growth</Link>
        </section>
      </div>
    </div>
  );
}
