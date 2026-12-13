// src/features/tools/habit-tracker/components/DashboardView.tsx
"use client";

import { Check, Trash2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { completionRate, currentStreak, isDone, lastDays } from "../lib/habits";
import type { Completions, Habit } from "../types";

const HISTORY_DAYS = 14;
const RATE_DAYS = 30;

interface DashboardViewProps {
  habits: Habit[];
  completions: Completions;
  today: string;
  onRemove: (habitId: string) => void;
}

export function DashboardView({ habits, completions, today, onRemove }: DashboardViewProps) {
  const days = lastDays(today, HISTORY_DAYS);
  const doneToday = habits.filter((habit) => isDone(completions, today, habit.id)).length;
  const bestStreak = habits.reduce((best, habit) => Math.max(best, currentStreak(completions, habit.id, today)), 0);
  const averageRate =
    habits.length === 0
      ? 0
      : Math.round(
          habits.reduce((sum, habit) => sum + completionRate(completions, habit.id, today, RATE_DAYS), 0) / habits.length,
        );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-3 gap-3">
        <StatCard label="Today" value={`${doneToday}/${habits.length}`} />
        <StatCard label="Best streak" value={`${bestStreak} days`} />
        <StatCard label={`${RATE_DAYS}-day rate`} value={`${averageRate}%`} />
      </div>

      <div className="space-y-3">
        <h2 className="text-base font-semibold">Last {HISTORY_DAYS} days</h2>
        {habits.length === 0 ? (
          <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
            No habits yet. Add a habit on the Today tab to see streaks here.
          </p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {habits.map((habit) => {
              const rate = completionRate(completions, habit.id, today, RATE_DAYS);
              const streak = currentStreak(completions, habit.id, today);
              const doneDays = days.filter((day) => isDone(completions, day, habit.id)).length;
              return (
                <Card key={habit.id}>
                  <CardHeader className="flex-row items-center gap-2 space-y-0">
                    <CardTitle className="min-w-0 flex-1 truncate">{habit.name}</CardTitle>
                    <span
                      className="text-sm text-muted-foreground"
                      aria-label={`${rate} percent done in the last ${RATE_DAYS} days`}
                    >
                      {rate}%
                    </span>
                    <DeleteHabit name={habit.name} onConfirm={() => onRemove(habit.id)} />
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div
                      role="img"
                      aria-label={`${doneDays} of ${HISTORY_DAYS} days done`}
                      className="flex flex-wrap gap-1"
                    >
                      {days.map((day) => {
                        const done = isDone(completions, day, habit.id);
                        return (
                          <span
                            key={day}
                            title={`${day}: ${done ? "done" : "not done"}`}
                            className={cn("size-4 rounded-sm", done ? "bg-primary" : "bg-muted")}
                          />
                        );
                      })}
                    </div>
                    <p className="flex items-center gap-1 text-sm text-muted-foreground">
                      <Check className="size-4" aria-hidden />
                      Streak: {streak} {streak === 1 ? "day" : "days"}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <Card size="sm">
      <CardContent className="flex flex-col items-center gap-1 text-center">
        <span className="text-lg font-semibold tabular-nums sm:text-xl">{value}</span>
        <span className="text-xs text-muted-foreground">{label}</span>
      </CardContent>
    </Card>
  );
}

function DeleteHabit({ name, onConfirm }: { name: string; onConfirm: () => void }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button type="button" variant="ghost" size="icon" className="size-11 sm:size-8" aria-label={`Delete ${name}`}>
          <Trash2 className="text-destructive" />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete {name}?</AlertDialogTitle>
          <AlertDialogDescription>Its streak and history will be removed.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm} className="bg-destructive text-white hover:bg-destructive/90">
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
