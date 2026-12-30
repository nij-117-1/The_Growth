// Adopted design (design-lab, 2026-12-30). Differs on purpose: the three steps are a trail with only the
// current one opened up, the one primary button sits inside it, and a 14-day record sits beside it.
import Link from "next/link";
import { ArrowRight, Check, ChevronDown, Minus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { parseDateKey } from "@/features/tools/tasks/lib/dates";
import type { DayMark, SessionView, StationView } from "../lib/view";

const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";
const textLink = `inline-flex min-h-11 items-center rounded-sm font-medium underline underline-offset-4 sm:min-h-6 ${focusRing}`;

function Marker({ station, number, current }: { station: StationView; number: number; current: boolean }) {
  const look =
    station.state === "done"
      ? "border-primary bg-primary text-primary-foreground"
      : current
        ? "border-primary bg-background ring-4 ring-primary/20"
        : "border-border bg-background text-muted-foreground";
  return (
    <span aria-hidden="true" className={`relative z-10 flex size-9 shrink-0 items-center justify-center rounded-full border-2 text-sm font-semibold ${look}`}>
      {station.state === "done" ? <Check className="size-5" /> : station.state === "clear" ? <Minus className="size-4" /> : number}
    </span>
  );
}

function CurrentStep({ station }: { station: StationView }) {
  return (
    <div className="space-y-3 rounded-2xl border border-primary bg-card p-4 sm:p-6">
      <div className="space-y-1">
        <p className="text-sm font-medium text-muted-foreground">Up next</p>
        <h2 className="text-xl font-semibold tracking-tight">{station.title}</h2>
        <p className="text-sm font-medium">{station.detail}</p>
        <p className="text-sm text-muted-foreground">{station.about}</p>
      </div>
      <Button asChild className="h-12 w-full px-6 text-base sm:w-auto">
        <Link href={station.start.href}>
          Start: {station.start.title}
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </Button>
      {station.others.length > 0 && (
        <details className="group text-sm">
          <summary className={`flex min-h-11 cursor-pointer list-none items-center gap-1 rounded-sm font-medium sm:min-h-8 [&::-webkit-details-marker]:hidden ${focusRing}`}>
            Pick a different one
            <ChevronDown className="size-4 motion-safe:transition-transform group-open:rotate-180" aria-hidden="true" />
          </summary>
          <ul className="flex flex-wrap gap-2 pt-2">
            {station.others.map((choice) => (
              <li key={choice.href}>
                <Link href={choice.href} className={`inline-flex min-h-11 items-center rounded-full border px-4 hover:bg-accent sm:min-h-9 ${focusRing}`}>
                  {choice.title}
                </Link>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

const LEVEL_TEXT = ["no practice", "some practice", "memory exercise and thinking set"];
const LEVEL_LOOK = ["border-border bg-background text-muted-foreground", "border-primary bg-primary/20 text-foreground", "border-primary bg-primary text-primary-foreground"];

function History({ days, practised }: { days: DayMark[]; practised: number }) {
  return (
    <section aria-labelledby="session-history" className="space-y-3 rounded-2xl border bg-card p-4">
      <div className="space-y-1">
        <h2 id="session-history" className="font-semibold">Last {days.length} days</h2>
        <p className="text-sm text-muted-foreground">
          {practised === 0 ? "Your practice days will fill in here." : `You practised on ${practised} of them.`}
        </p>
      </div>
      <ol className="grid grid-cols-7 gap-1.5">
        {days.map((mark) => {
          const date = parseDateKey(mark.day);
          const label = `${date.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}${mark.today ? " (today)" : ""}: ${LEVEL_TEXT[mark.level]}`;
          return (
            <li
              key={mark.day}
              title={label}
              className={`flex aspect-square items-center justify-center rounded-lg border text-xs font-medium ${LEVEL_LOOK[mark.level]} ${mark.today ? "ring-2 ring-ring ring-offset-2 ring-offset-card" : ""}`}
            >
              <span aria-hidden="true">{date.getDate()}</span>
              <span className="sr-only">{label}</span>
            </li>
          );
        })}
      </ol>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <li className="flex items-center gap-1.5">
          <span aria-hidden="true" className={`size-3 rounded-sm border ${LEVEL_LOOK[1]}`} />
          Some practice
        </li>
        <li className="flex items-center gap-1.5">
          <span aria-hidden="true" className={`size-3 rounded-sm border ${LEVEL_LOOK[2]}`} />
          Memory and thinking
        </li>
      </ul>
    </section>
  );
}

function CheckInCard({ due, daysAgo }: { due: boolean; daysAgo: number | null }) {
  return (
    <section aria-labelledby="session-check" className="space-y-1 rounded-2xl border bg-card p-4 text-sm">
      <h2 id="session-check" className="text-base font-semibold">Are you improving?</h2>
      <p className="text-muted-foreground">
        {due
          ? "A 5-minute check-in gives you a number to compare. Once a month is enough."
          : daysAgo === 0
            ? "You did a check-in today."
            : `Your last check-in was ${daysAgo} ${daysAgo === 1 ? "day" : "days"} ago.`}
      </p>
      <Link href="/personal/brain-check-in" className={textLink}>
        {due ? "Take the brain check-in" : "See your check-ins"}
      </Link>
    </section>
  );
}

/** `logFailed`: the practice log could not be read, so history and finished steps are unknown. */
export function DailySession({ view, logFailed }: { view: SessionView; logFailed: boolean }) {
  const { stations, current } = view;
  return (
    <div className="mx-auto w-full max-w-5xl space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">Daily brain session</h1>
        <p className="text-sm text-muted-foreground">
          {current ? `About ${view.minutesLeft} minutes left today.` : "That is today's session."} Missed a day? Just carry on.
        </p>
      </header>

      {logFailed && (
        <p role="alert" className="rounded-xl border border-destructive p-3 text-sm">
          Your practice history could not be loaded, so finished steps may not be marked.{" "}
          <Link href="/think/session" className={textLink}>Try again</Link>
        </p>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-4">
          {!current && (
            <div role="status" className="space-y-1 rounded-2xl border border-primary bg-primary/10 p-4 sm:p-6">
              <p className="text-xl font-semibold tracking-tight">All done for today.</p>
              <p className="text-sm">
                Come back tomorrow, or <Link href="/think" className={textLink}>keep exploring Think</Link>.
              </p>
            </div>
          )}
          {view.isNew && !logFailed && current && (
            <p className="text-sm">New here? Press Start. There is nothing to set up and you cannot get it wrong.</p>
          )}

          <ol aria-label="Today's steps">
            {stations.map((station, index) => {
              const isCurrent = station.id === current?.id;
              return (
                <li key={station.id} aria-current={isCurrent ? "step" : undefined} className="relative flex gap-3 pb-3 last:pb-0 sm:gap-4">
                  {index < stations.length - 1 && <span aria-hidden="true" className="absolute top-8 -bottom-6 left-[1.0625rem] w-0.5 bg-border" />}
                  <div className={isCurrent ? "pt-4 sm:pt-6" : "pt-3"}>
                    <Marker station={station} number={index + 1} current={isCurrent} />
                  </div>
                  <div className="min-w-0 flex-1">
                    {isCurrent ? (
                      <CurrentStep station={station} />
                    ) : (
                      <Link href={station.start.href} className={`flex min-h-15 items-center justify-between gap-3 rounded-xl px-3 py-2 hover:bg-accent ${focusRing}`}>
                        <span className="min-w-0">
                          <span className="block font-medium">{station.title}</span>
                          <span className="block text-sm text-muted-foreground">{station.detail}</span>
                        </span>
                        <ArrowRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                      </Link>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </div>

        <div className="min-w-0 space-y-4">
          {!logFailed && <History days={view.days} practised={view.daysPractised} />}
          {!logFailed && <CheckInCard due={view.checkDue} daysAgo={view.checkedDaysAgo} />}
        </div>
      </div>
    </div>
  );
}
