/** Today's advice, the last seven days and the weekly load. Read-only. */
import Link from "next/link";
import { BatteryLow, CircleHelp, Gauge, Sun, type LucideIcon } from "lucide-react";
import type { DayLog } from "../../types";
import type { Readiness } from "../../lib/readiness";
import { advice, bigJump, careReasons, dayName, EXAMPLE_ANSWERS, load, reasons, week, weeklyLoads } from "../lib/recovery";

export const ADVICE: Record<Readiness, { title: string; text: string; icon: LucideIcon }> = {
  unknown: { title: "No advice yet", text: "Log your sleep, energy, soreness or stress for today and you will see it here.", icon: CircleHelp },
  normal: { title: "A normal day", text: "Nothing you logged says to hold back. Do what you planned.", icon: Sun },
  easy: { title: "Go easy today", text: "Keep it lighter or shorter than usual, and leave the hardest work for another day.", icon: Gauge },
  rest: { title: "Rest if you can", text: "Choose rest or something very gentle. If you have to work, take breaks and ask for help where you can.", icon: BatteryLow },
};

/** Shown when nothing is logged for today. Worked from EXAMPLE_ANSWERS, so it matches what the rules really say. */
function exampleLine(): string {
  const example = advice({ date: "", ...EXAMPLE_ANSWERS, sessionMinutes: null, effort: null, pain: false, note: "" });
  return `For example, ${EXAMPLE_ANSWERS.sleepHours} hours of sleep and energy ${EXAMPLE_ANSWERS.energy} out of 5 gives "${ADVICE[example].title}". Nothing is saved until you tap Save.`;
}

export function TodayAdvice({ logs, today, preview = false }: { logs: DayLog[]; today: string; preview?: boolean }) {
  const log = logs.find((item) => item.date === today) ?? null;
  const level = advice(log);
  const { title, text, icon: Icon } = ADVICE[level];
  const why = log && level !== "unknown" ? reasons(log) : [];
  const care = careReasons(logs, today);
  const slept = week(logs, today).flatMap((day) => (day.log?.sleepHours != null ? [day.log.sleepHours] : []));
  const shortSleep = slept.length >= 3 && slept.reduce((sum, hours) => sum + hours, 0) / slept.length < 7;
  return (
    <section aria-labelledby="advice-title" className="space-y-3 rounded-xl border bg-card p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <Icon className="mt-1 size-7 shrink-0 text-primary" aria-hidden="true" />
        <div className="min-w-0 space-y-1">
          {preview && <p className="text-xs font-medium text-muted-foreground">Preview from your answers. Not saved yet.</p>}
          <h2 id="advice-title" className="text-xl font-bold">
            {title}
          </h2>
          <p className="text-sm">{text}</p>
          {level === "unknown" && <p className="text-sm text-muted-foreground">{exampleLine()}</p>}
          {why.length > 0 && <p className="text-sm text-muted-foreground">Because {why.join(", ")}.</p>}
          {(log?.stress ?? 0) >= 4 && (
            <Link href="/personal/feel/stress" className="inline-flex min-h-11 items-center text-sm underline underline-offset-4">Feeling stressed? Take a few minutes</Link>
          )}
        </div>
      </div>
      {shortSleep && (
        <p className="rounded-lg border bg-muted/50 p-3 text-sm">
          Your sleep has averaged under 7 hours this week. Adults usually need 7 or more, teenagers 8 to 10.{" "}
          <Link href="/personal/body/sleep" className="inline-flex min-h-11 items-center underline underline-offset-4">Work on sleep</Link>
        </p>
      )}
      {care.length > 0 && (
        <div className="space-y-1 rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm">
          {care.includes("pain") && <p>You noted pain this week. Stop what hurts and have it checked by a qualified health professional.</p>}
          {care.includes("exhaustion") && (
            <p>Your energy has been low on several days lately. Tiredness that lasts is worth talking over with a qualified health professional.</p>
          )}
          <p className="text-muted-foreground">If something is severe or sudden, get medical help now.</p>
        </div>
      )}
      <p className="text-xs text-muted-foreground">A simple guide from your own answers. It is not a medical check.</p>
    </section>
  );
}

const shown = (value: number | null) => (value === null ? "–" : value);

export function WeekGlance({ logs, today }: { logs: DayLog[]; today: string }) {
  const days = week(logs, today);
  const most = Math.max(1, ...days.map((day) => load(day.log)));
  return (
    <section aria-labelledby="week-title" className="space-y-3 rounded-xl border bg-card p-4">
      <h2 id="week-title" className="text-lg font-semibold">
        Your last 7 days
      </h2>
      <ul className="divide-y">
        {days.map(({ date, log }) => (
          <li key={date} className="space-y-1 py-2">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
              <span className="font-medium">{date === today ? "Today" : dayName(date)}</span>
              {log?.pain && <span className="font-medium text-destructive">Pain noted</span>}
              {!log && <span className="text-muted-foreground">Not logged</span>}
            </div>
            {log && (
              <p className="text-xs text-muted-foreground">
                Sleep {log.sleepHours === null ? "–" : `${log.sleepHours} h`} · Energy {shown(log.energy)} · Soreness {shown(log.soreness)} · Stress{" "}
                {shown(log.stress)} · Load {load(log) || "–"}
              </p>
            )}
            {load(log) > 0 && (
              <div className="h-1.5 rounded-full bg-muted" aria-hidden="true">
                <div className="h-full rounded-full bg-primary" style={{ width: `${(load(log) / most) * 100}%` }} />
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function WeeklyLoad({ logs, today }: { logs: DayLog[]; today: string }) {
  const totals = weeklyLoads(logs, today);
  const labels = ["Last 7 days", "Week before", "2 weeks before", "3 weeks before"];
  return (
    <section aria-labelledby="load-title" className="space-y-3 rounded-xl border bg-card p-4">
      <h2 id="load-title" className="text-lg font-semibold">
        Weekly load
      </h2>
      <p className="text-sm text-muted-foreground">Minutes × how hard it felt. Compare it with your own weeks, not with anyone else.</p>
      {totals.every((total) => total === 0) ? (
        <p className="text-sm">Add minutes and effort to a day (for example 60 minutes at 5 = 300) to see your load.</p>
      ) : (
        <dl className="space-y-1 text-sm">
          {totals.map((total, index) => (
            <div key={labels[index]} className="flex justify-between gap-3">
              <dt className="text-muted-foreground">{labels[index]}</dt>
              <dd className={index === 0 ? "font-semibold tabular-nums" : "tabular-nums"}>{total}</dd>
            </div>
          ))}
        </dl>
      )}
      {bigJump(totals) && (
        <p className="rounded-lg border bg-muted/50 p-3 text-sm">
          The last 7 days are well above your recent weeks. Building up more slowly, with an easier day or two, is usually kinder to your body.
        </p>
      )}
    </section>
  );
}
