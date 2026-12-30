// Adopted design (design-lab, 2026-12-30). Differs on purpose: a seven-day strip shows what was finished each day (the proof of progress), Today is a short list of rows instead of four tiles, and the next step stays first with its action beside it.
// src/features/growth/components/GrowthOverview.tsx
/** My Growth: one next step, what this week looked like, what is left today, then the numbers. */
import Link from "next/link";
import { ArrowRight, CalendarCheck, Sprout } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/features/common/components/page-header";
import type { GrowthData } from "../lib/data";
import type { Step } from "../lib/next-step";
import type { WeekStrip as Strip } from "../lib/week-strip";
import { WeekStrip } from "./WeekStrip";

interface Stat {
  label: string;
  /** Null when the source could not be read. */
  value: string | null;
  note: string;
  href: string;
}

const TILE_LINK =
  "block h-full rounded-xl border border-border bg-card p-3 outline-none transition-colors hover:border-primary/40 focus-visible:ring-2 focus-visible:ring-ring sm:p-4";

function StatGrid({ title, stats }: { title: string; stats: Stat[] }) {
  const id = `growth-${title.toLowerCase().replace(/\W+/g, "-")}`;
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="mb-3 text-lg font-semibold">
        {title}
      </h2>
      <ul className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
        {stats.map((stat) => (
          <li key={stat.label} className="min-w-0">
            <Link href={stat.href} className={TILE_LINK}>
              <span className="block text-sm text-muted-foreground">{stat.label}</span>
              <span className="block text-2xl font-bold tracking-tight tabular-nums">{stat.value ?? "—"}</span>
              <span className="block text-xs text-muted-foreground">{stat.value === null ? "Could not load" : stat.note}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Today as rows: the label and value on one line, so a zero does not look like a card to read. */
function TodayRows({ stats }: { stats: Stat[] }) {
  return (
    <section aria-labelledby="growth-today">
      <h2 id="growth-today" className="mb-3 text-lg font-semibold">
        Today
      </h2>
      <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
        {stats.map((stat) => (
          <li key={stat.label}>
            <Link
              href={stat.href}
              className="flex min-h-11 items-center justify-between gap-3 px-4 py-2 outline-none transition-colors hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
            >
              <span className="min-w-0">
                <span className="block text-sm font-medium">{stat.label}</span>
                <span className="block text-xs text-muted-foreground">{stat.value === null ? "Could not load" : stat.note}</span>
              </span>
              <span className="flex shrink-0 items-center gap-2">
                <span className="text-lg font-semibold tabular-nums">{stat.value ?? "—"}</span>
                <ArrowRight className="size-4 text-muted-foreground" aria-hidden="true" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function GrowthOverview({ data, steps, week }: { data: GrowthData; steps: Step[]; week: Strip }) {
  const { memory, questionsDue, practice, milestones, feedback, goals, tasks, habits, reviews, gym, path } = data;
  const [first, ...rest] = steps;
  const lastChange = reviews?.find((review) => review.changeNext)?.changeNext;
  const dueReviews = memory && questionsDue !== null ? memory.dueNow + questionsDue : null;

  const today: Stat[] = [
    {
      label: "Due for review",
      value: dueReviews === null ? null : String(dueReviews),
      note: memory && questionsDue !== null ? `${memory.dueNow} sets, ${questionsDue} questions` : "",
      href: "/remember/memory-revision",
    },
    {
      label: "Habits today",
      value: habits ? `${habits.today.done}/${habits.today.scheduled}` : null,
      note: habits?.today.scheduled ? "done so far" : "none scheduled",
      href: "/tasks/daily-schedule",
    },
    {
      label: "Overdue tasks",
      value: tasks ? String(tasks.overdue) : null,
      note: tasks?.overdue ? "need a decision" : "all clear",
      href: "/tasks",
    },
    {
      label: "Open goals",
      value: goals ? String(goals.open.length) : null,
      note: goals ? `${goals.doneCount} completed` : "",
      href: "/tasks/promise-land",
    },
  ];

  const week7: Stat[] = [
    {
      label: "Practice",
      value: practice ? `${practice.totalMinutesLast7Days} min` : null,
      note: practice ? `${practice.sessionsLast7Days} sessions, ${practice.currentStreakDays}-day streak` : "",
      href: "/organise/practice-log",
    },
    {
      label: "Reviews done",
      value: memory ? String(memory.reviewedLast7Days) : null,
      note:
        memory?.retentionLast30DaysPercent != null
          ? `${memory.retentionLast30DaysPercent}% recalled over 30 days`
          : "saved sets",
      href: "/remember/memory-revision",
    },
    {
      label: "Habits kept",
      value: habits ? `${habits.week.done}/${habits.week.scheduled}` : null,
      note: "scheduled check-ins",
      href: "/tasks/daily-schedule",
    },
    { label: "Tasks finished", value: tasks ? String(tasks.doneLast7Days) : null, note: "in 7 days", href: "/tasks" },
  ];

  const overall: Stat[] = [
    {
      label: "Milestones",
      value: milestones ? `${milestones.achieved}/${milestones.total}` : null,
      note: milestones?.nextMilestoneTitle ? `Next: ${milestones.nextMilestoneTitle}` : "achieved",
      href: "/learn/milestones",
    },
    {
      label: "Evidence collected",
      value: milestones ? String(milestones.evidenceCount) : null,
      note: "items you can show",
      href: "/learn/milestones",
    },
    ...(feedback && feedback.count > 0
      ? [
          {
            label: "Visual feedback",
            value: feedback.averageRatingLast3 === null ? String(feedback.count) : `${feedback.averageRatingLast3}/5`,
            note: feedback.weakestCriterion ? `Work on: ${feedback.weakestCriterion}` : "latest ratings",
            href: "/create/visual-feedback",
          },
        ]
      : []),
  ];

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 sm:space-y-8">
      <PageHeader
        icon={Sprout}
        title="My Growth"
        description={
          data.subject
            ? `Your next step and progress. Learning and practice numbers are for ${data.subject}.`
            : "Your next step and progress."
        }
        actions={
          <>
            <Button asChild variant="outline" className="h-11 sm:h-9">
              <Link href="/personal/log">Activity log</Link>
            </Button>
            <Button asChild variant="outline" className="h-11 sm:h-9">
              <Link href="/personal/review">
                <CalendarCheck className="size-4" aria-hidden="true" />
                Weekly review
              </Link>
            </Button>
          </>
        }
      />

      {!data.subject && (
        <p className="rounded-xl border border-border bg-muted/40 p-4 text-sm">
          Learning and practice progress is tracked per subject.{" "}
          <Link href="/learn" className="font-medium text-primary underline underline-offset-4 pointer-coarse:py-3">
            Choose a master subject
          </Link>{" "}
          to see it here.
        </p>
      )}

      <section aria-labelledby="growth-next" className="rounded-2xl border border-primary/30 bg-primary/5 p-4 sm:p-6">
        <h2 id="growth-next" className="text-sm font-medium text-muted-foreground">
          Your next step
        </h2>
        {first ? (
          <div className="mt-1 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-xl font-semibold break-words">{first.title}</p>
              <p className="text-sm text-muted-foreground">{first.reason}</p>
            </div>
            <Button asChild className="h-11 shrink-0">
              <Link href={first.href}>
                {first.action}
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        ) : (
          <p className="mt-1 text-xl font-semibold">You are up to date. Enjoy it, or learn something new.</p>
        )}
        {rest.length > 0 && (
          <ul aria-label="After that" className="mt-4 divide-y divide-border border-t border-border">
            {rest.slice(0, 3).map((step) => (
              <li key={step.id}>
                <Link
                  href={step.href}
                  className="flex min-h-11 items-center justify-between gap-3 py-2 text-sm outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="min-w-0 break-words">{step.title}</span>
                  <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <WeekStrip strip={week} />

      {lastChange && (
        <p className="rounded-xl border border-border bg-card p-4 text-sm break-words">
          <span className="font-medium">The change you chose: </span>
          {lastChange}
        </p>
      )}

      <TodayRows stats={today} />
      <StatGrid title="Last 7 days" stats={week7} />
      <StatGrid title="Overall" stats={overall} />

      {(path === null || path.active) && (
        <p className="text-sm">
          <Link href="/path" className="flex min-h-11 items-center gap-2 rounded-xl border border-border bg-card p-4 outline-none hover:border-primary/40 focus-visible:ring-2 focus-visible:ring-ring">
            <span className="min-w-0 flex-1 break-words">
              <span className="font-medium">My Path: </span>
              {path?.active
                ? `${path.active.goal}. Checkpoints ticked: ${path.active.done} of ${path.active.total}. Sessions in the last 7 days: ${path.sessionsLast7Days}.`
                : "Could not load"}
            </span>
            <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
          </Link>
        </p>
      )}

      <p className="text-sm">
        <Link
          href={gym?.attempts ? "/gym/work" : "/gym"}
          className="flex min-h-11 items-center gap-2 rounded-xl border border-border bg-card p-4 outline-none hover:border-primary/40 focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="min-w-0 flex-1">
            <span className="font-medium">Mind Gym: </span>
            {gym === null
              ? "Could not load"
              : gym.days
                ? `practised on ${gym.days} of the last 7 days (saved attempts: ${gym.attempts})`
                : "nothing in the last 7 days. One exercise takes about 10 minutes."}
          </span>
          <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
        </Link>
      </p>
    </div>
  );
}
