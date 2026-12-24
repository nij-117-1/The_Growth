// src/features/tools/daily-schedule/components/InsightsView.tsx
/** Dashboard tab: summary metrics, a 30-day trend, weekday averages, a year heatmap, and per-habit metrics. */
"use client";

import Link from "next/link";
import { useMemo } from "react";
import type { ChartConfiguration } from "chart.js";
import { ChevronRight, Flame, Trophy, Calendar, CalendarCheck, CircleCheck, Medal, TrendingUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { parseDateKey } from "../lib/dates";
import { COLOR_CLASSES, activeHabits } from "../lib/habits";
import { dailyTrend, heatmap, overviewMetrics, weekdayAverages } from "../lib/metrics";
import type { HabitData } from "../types";
import { ChartCanvas } from "./charts/ChartCanvas";
import { Heatmap } from "./charts/Heatmap";

const TREND_DAYS = 30;
const HEATMAP_DAYS = 365;
const ACCENT = "#f97316";

interface InsightsViewProps {
  data: HabitData;
  today: string;
}

function percentText(value: number | null): string {
  return value === null ? "—" : `${value}%`;
}

function shortDay(day: string): string {
  return parseDateKey(day).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function InsightsView({ data, today }: InsightsViewProps) {
  const habits = useMemo(() => activeHabits(data.habits), [data.habits]);
  const metrics = useMemo(() => overviewMetrics(data, data.habits, today), [data, today]);
  const trend = useMemo(() => dailyTrend(data, habits, today, TREND_DAYS), [data, habits, today]);
  const weekdays = useMemo(() => weekdayAverages(data, habits, today), [data, habits, today]);
  const cells = useMemo(
    () => heatmap(data, habits, today, HEATMAP_DAYS).map((cell) => ({ day: cell.day, ratio: cell.ratio })),
    [data, habits, today],
  );

  const trendConfig = useMemo<ChartConfiguration<"line">>(
    () => ({
      type: "line",
      data: {
        labels: trend.map((point) => shortDay(point.day)),
        datasets: [
          {
            label: "Done",
            data: trend.map((point) => point.percent),
            borderColor: ACCENT,
            backgroundColor: "rgba(249, 115, 22, 0.15)",
            fill: true,
            tension: 0.3,
            pointRadius: 3,
            pointHoverRadius: 5,
            spanGaps: false,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        plugins: { legend: { display: false } },
        scales: {
          y: { min: 0, max: 100, ticks: { callback: (value) => `${value}%` } },
          x: { ticks: { maxTicksLimit: 7, autoSkip: true } },
        },
      },
    }),
    [trend],
  );

  const weekdayConfig = useMemo<ChartConfiguration<"bar">>(
    () => ({
      type: "bar",
      data: {
        labels: weekdays.map((entry) => entry.short),
        datasets: [
          {
            label: "Average done",
            data: weekdays.map((entry) => entry.percent ?? 0),
            backgroundColor: weekdays.map((entry) =>
              entry.percent === null ? "rgba(128,128,128,0.25)" : "rgba(249, 115, 22, 0.75)",
            ),
            borderRadius: 4,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        plugins: { legend: { display: false } },
        scales: { y: { min: 0, max: 100, ticks: { callback: (value) => `${value}%` } } },
      },
    }),
    [weekdays],
  );

  if (habits.length === 0) {
    return (
      <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
        No active tasks yet. Add one on the Today tab, then come back to see your progress.
      </p>
    );
  }

  const streakUnit = metrics.bestCurrentStreak === 1 ? metrics.bestStreakUnit : `${metrics.bestStreakUnit}s`;
  const todayPercent = metrics.todayDue === 0 ? null : Math.round((metrics.todayDone / metrics.todayDue) * 100);
  const summaryCards = [
    { label: `Today (${metrics.todayDone} of ${metrics.todayDue})`, value: percentText(todayPercent), icon: CircleCheck },
    { label: "7-day rate", value: percentText(metrics.rate7), icon: CalendarCheck },
    { label: "All-done day streak", value: `${metrics.dayStreak} ${metrics.dayStreak === 1 ? "day" : "days"}`, icon: Flame },
    { label: "Longest day streak", value: `${metrics.longestDayStreak} ${metrics.longestDayStreak === 1 ? "day" : "days"}`, icon: Medal },
    { label: "30-day rate", value: percentText(metrics.rate30), icon: TrendingUp },
    { label: "Perfect days (30)", value: String(metrics.perfectDays30), icon: Calendar },
    { label: "Best task streak", value: `${metrics.bestCurrentStreak} ${streakUnit}`, icon: Flame },
    { label: "Best weekday", value: metrics.bestWeekday ?? "—", icon: Trophy },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {summaryCards.map((card) => (
          <Card key={card.label} size="sm">
            <CardContent className="flex flex-col gap-1">
              <card.icon className="size-4 text-muted-foreground" aria-hidden />
              <span className="text-lg font-semibold tabular-nums sm:text-xl">{card.value}</span>
              <span className="text-xs text-muted-foreground">{card.label}</span>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Last {TREND_DAYS} days</CardTitle>
          </CardHeader>
          <CardContent>
            <ChartCanvas
              config={trendConfig}
              label={`Line chart of the percentage of tasks done each day for the last ${TREND_DAYS} days`}
              summary={`Daily completion, last ${TREND_DAYS} days: ${trend.map((p) => `${shortDay(p.day)} ${percentText(p.percent)}`).join(", ")}.`}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>By weekday (last 90 days)</CardTitle>
          </CardHeader>
          <CardContent>
            <ChartCanvas
              config={weekdayConfig}
              label="Bar chart of the average percentage done for each weekday"
              summary={`Average done by weekday: ${weekdays.map((w) => `${w.short} ${percentText(w.percent)}`).join(", ")}.`}
              height={220}
            />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Year at a glance</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <Heatmap cells={cells} summary={`Heatmap of the last ${HEATMAP_DAYS} days. Darker means more tasks done that day.`} />
          <p className="text-xs text-muted-foreground">Darker squares mean more of that day&apos;s tasks were done. Weekly tasks are not included here.</p>
        </CardContent>
      </Card>

      <section aria-labelledby="per-habit-heading" className="space-y-3">
        <h2 id="per-habit-heading" className="text-base font-semibold">Per task</h2>
        <ul className="grid gap-3 md:grid-cols-2">
          {metrics.habits.map((habit) => {
            const colors = COLOR_CLASSES[habit.color];
            return (
              <li key={habit.id}>
                <Link
                  href={`/tasks/daily-schedule/${habit.id}`}
                  className="flex items-center gap-3 rounded-xl border bg-card p-4 outline-none transition-colors hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className={cn("size-2.5 shrink-0 rounded-full", colors.bar)} aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{habit.name}</span>
                    <span className="block text-sm text-muted-foreground">
                      30-day {percentText(habit.rate30)} · streak {habit.current} · best {habit.longest} · total {habit.total}
                    </span>
                  </span>
                  <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
