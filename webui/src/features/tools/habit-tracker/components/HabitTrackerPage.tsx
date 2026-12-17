// src/features/tools/habit-tracker/components/HabitTrackerPage.tsx
"use client";

import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useHabitStore } from "../hooks/useHabitStore";
import { useToday } from "../hooks/useToday";
import type { HabitData, HabitView } from "../types";
import { InsightsView } from "./InsightsView";
import { ManageView } from "./ManageView";
import { TodayView } from "./TodayView";

interface HabitTrackerPageProps {
  initialData: HabitData;
}

/** Habit Tracker: log today's habits, read the charts and metrics, or add and edit habits. */
export function HabitTrackerPage({ initialData }: HabitTrackerPageProps) {
  const store = useHabitStore(initialData);
  const today = useToday();
  const [view, setView] = useState<HabitView>("today");

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4 sm:space-y-6">
      <Tabs value={view} onValueChange={(value) => setView(value as HabitView)}>
        <TabsList className="h-11 w-full sm:h-8 sm:w-fit">
          <TabsTrigger value="today" className="h-full">Today</TabsTrigger>
          <TabsTrigger value="insights" className="h-full">Insights</TabsTrigger>
          <TabsTrigger value="manage" className="h-full">Manage</TabsTrigger>
        </TabsList>

        <TabsContent value="today" className="mt-4">
          {today ? <TodayView store={store} today={today} onManage={() => setView("manage")} /> : <p className="text-sm text-muted-foreground">Loading habits…</p>}
        </TabsContent>

        <TabsContent value="insights" className="mt-4">
          {today ? <InsightsView data={store.data} today={today} /> : <p className="text-sm text-muted-foreground">Loading metrics…</p>}
        </TabsContent>

        <TabsContent value="manage" className="mt-4">
          <ManageView store={store} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
