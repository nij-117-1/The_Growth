// src/features/tools/habit-tracker/components/HabitDetail.tsx
/** One habit's page: metrics, a year heatmap, a 60-day history chart, and a quick log for today. */
"use client";

import Link from "next/link";
import { useMemo } from "react";
import type { ChartConfiguration } from "chart.js";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useHabitStore } from "../hooks/useHabitStore";
import { useToday } from "../hooks/useToday";
import { addDays, dateKey, parseDateKey } from "../lib/dates";
import { amountOn, COLOR_CLASSES, describeFrequency, isDone, isScheduled } from "../lib/habits";
import { completionRate, currentStreak, dailySeries, longestStreak, totalLogged } from "../lib/metrics";
import type { Habit, HabitData } from "../types";
import { ChartCanvas } from "./charts/ChartCanvas";
import { Heatmap } from "./charts/Heatmap";

const HISTORY_DAYS = 60;
const HEATMAP_DAYS = 365;

interface HabitDetailProps {
  initialData: HabitData;
  habitId: string;
}

export function HabitDetail({ initialData, habitId }: HabitDetailProps) {
  const store = useHabitStore(initialData);
  const today = useToday();
  const habit = store.habits.find((item) => item.id === habitId);

  if (!habit) return <p className="text-sm text-muted-foreground">This habit no longer exists.</p>;
  if (!today) return <p className="text-sm text-muted-foreground">Loading…</p>;

  return <Body habit={habit} data={store.data} today={today} onToggle={() => store.toggleDay(habit.id, today)} onLog={(value) => store.logAmount(habit.id, today, value)} />;
}

function Body({
  habit,
  data,
  today,
  onToggle,
  onLog,
}: {
  habit: Habit;
  data: HabitData;
  today: string;
  onToggle: () => void;
  onLog: (value: number) => void;
}) {
  const colors = COLOR_CLASSES[habit.color];
  const unit = habit.unit ? ` ${habit.unit}` : "";
  const todayAmount = amountOn(data, habit, today);
  const todayDone = isDone(data, habit, today);
  const dueToday = isScheduled(habit, today);

  const rate30 = completionRate(data, habit, today, 30);
  const rate90 = completionRate(data, habit, today, 90);
  const current = currentStreak(data, habit, today);
  const longest = longestStreak(data, habit, today);
  const total = totalLogged(data, habit);
  const periodWord = habit.frequency === "perWeek" ? "week" : "day";

  const cells = useMemo(
    () =>
      dailySeries(data, habit, today, HEATMAP_DAYS).map((point) => ({
        day: point.day,
        ratio: point.scheduled || point.done ? (point.done ? 1 : 0) : null,
        title: `${parseDateKey(point.day).toLocaleDateString()}: ${point.amount}${unit}`,
      })),
    [data, habit, today, unit],
  );

  const history = useMemo(() => dailySeries(data, habit, today, HISTORY_DAYS), [data, habit, today]);
  const historyConfig = useMemo<ChartConfiguration<"bar">>(
    () => ({
      type: "bar",
      data: {
        labels: history.map((point) => parseDateKey(point.day).toLocaleDateString(undefined, { month: "short", day: "numeric" })),
        datasets: [
          {
            label: habit.target === null ? "Done (1 = yes)" : `Logged${unit}`,
            data: history.map((point) => point.amount),
            backgroundColor: history.map((point) => (point.done ? "rgba(34, 197, 94, 0.8)" : "rgba(128, 128, 128, 0.35)")),
            borderRadius: 3,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        plugins: { legend: { display: false } },
        scales: {
          y: { beginAtZero: true, ticks: { precision: 0 } },
          x: { ticks: { maxTicksLimit: 8, autoSkip: true } },
        },
      },
    }),
    [history, habit.target, unit],
  );

  const stats = [
    { label: "Current streak", value: `${current} ${current === 1 ? periodWord : `${periodWord}s`}` },
    { label: "Longest streak", value: `${longest} ${longest === 1 ? periodWord : `${periodWord}s`}` },
    { label: "30-day rate", value: rate30 === null ? "—" : `${rate30}%` },
    { label: "90-day rate", value: rate90 === null ? "—" : `${rate90}%` },
    { label: habit.target === null ? "Total ticks" : `Total${unit || " logged"}`, value: total.toLocaleString() },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <Button asChild variant="ghost" size="sm" className="h-11 md:h-8">
          <Link href="/tasks/habits">
            <ArrowLeft />
            All habits
          </Link>
        </Button>
      </div>

      <header className="flex items-center gap-3">
        <span className={cn("size-4 shrink-0 rounded-full", colors.bar)} aria-hidden />
        <div className="min-w-0">
          <h1 className="truncate text-xl font-bold tracking-tight sm:text-2xl">{habit.name}</h1>
          <p className="text-sm text-muted-foreground">
            {describeFrequency(habit)}
            {habit.target !== null ? ` · target ${habit.target}${unit}` : " · yes / no"}
          </p>
        </div>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>{dueToday ? "Today" : "Today (not due)"}</CardTitle>
        </CardHeader>
        <CardContent>
          {habit.target === null ? (
            <Button type="button" onClick={onToggle} aria-pressed={todayDone} className="h-11 w-full md:h-9 md:w-auto">
              {todayDone ? "Done today — tap to undo" : "Mark done today"}
            </Button>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <Input
                type="number"
                min={0}
                aria-label={`Amount today${unit}`}
                value={todayAmount}
                onChange={(event) => {
                  if (event.target.value === "") return;
                  const next = Number(event.target.value);
                  if (Number.isFinite(next)) onLog(next);
                }}
                className="h-11 w-28 md:h-8"
              />
              <span className="text-sm text-muted-foreground">of {habit.target}{unit}</span>
              {todayDone ? <span className="text-sm font-medium text-primary">Target reached</span> : null}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {stats.map((stat) => (
          <Card key={stat.label} size="sm">
            <CardContent className="flex flex-col items-center gap-1 text-center">
              <span className="text-lg font-semibold tabular-nums">{stat.value}</span>
              <span className="text-xs text-muted-foreground">{stat.label}</span>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Last {HISTORY_DAYS} days</CardTitle>
        </CardHeader>
        <CardContent>
          <ChartCanvas
            config={historyConfig}
            label={`Bar chart of ${habit.name} for the last ${HISTORY_DAYS} days`}
            summary={`Last ${HISTORY_DAYS} days: ${history.filter((p) => p.done).length} days met out of ${history.filter((p) => p.scheduled).length} scheduled.`}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Year at a glance</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <Heatmap
            cells={cells}
            tone={colors.bar}
            summary={`Heatmap of ${habit.name} for the last ${HEATMAP_DAYS} days. Darker squares are days it was done.`}
          />
          <p className="text-xs text-muted-foreground">
            Starting {dateKey(addDays(parseDateKey(today), -(HEATMAP_DAYS - 1)))} · grey squares are days it was not done.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
