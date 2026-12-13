// src/features/tools/habit-tracker/components/HabitTrackerPage.tsx
"use client";

import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useHabitStore } from "../hooks/useHabitStore";
import { useToday } from "../hooks/useToday";
import type { HabitData, HabitView } from "../types";
import { DashboardView } from "./DashboardView";
import { TodayView } from "./TodayView";

interface HabitTrackerPageProps {
  initialData: HabitData;
}

/** Habit Tracker: tick today's habits, or open the dashboard for streaks and history. */
export function HabitTrackerPage({ initialData }: HabitTrackerPageProps) {
  const store = useHabitStore(initialData);
  const today = useToday();
  const [view, setView] = useState<HabitView>("today");

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6">
      <p className="text-sm text-muted-foreground">
        Create daily habits, tick them off, and review streaks. Your habits are saved to your account.
      </p>

      <Tabs value={view} onValueChange={(value) => setView(value as HabitView)}>
        <TabsList>
          <TabsTrigger value="today">Today</TabsTrigger>
          <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
        </TabsList>

        <TabsContent value="today" className="mt-4">
          {today ? (
            <TodayView store={store} today={today} />
          ) : (
            <p className="text-sm text-muted-foreground">Loading habits…</p>
          )}
        </TabsContent>

        <TabsContent value="dashboard" className="mt-4">
          {today ? (
            <DashboardView
              habits={store.habits}
              completions={store.completions}
              today={today}
              onRemove={store.removeOne}
            />
          ) : (
            <p className="text-sm text-muted-foreground">Loading habits…</p>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
