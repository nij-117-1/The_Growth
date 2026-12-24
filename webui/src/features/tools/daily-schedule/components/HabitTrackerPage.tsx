// src/features/tools/daily-schedule/components/HabitTrackerPage.tsx
"use client";

import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useHabitStore } from "../hooks/useHabitStore";
import { useNow } from "../hooks/useToday";
import type { HabitData, HabitView } from "../types";
import { InsightsView } from "./InsightsView";
import { ManageView } from "./ManageView";
import { SaveError } from "./SaveError";
import { TodayView } from "./TodayView";

interface HabitTrackerPageProps {
  initialData: HabitData;
}

/** Daily Schedule: tick off today's tasks in time order, read the dashboard, or add and edit tasks. */
export function HabitTrackerPage({ initialData }: HabitTrackerPageProps) {
  const store = useHabitStore(initialData);
  const now = useNow();
  const today = now?.today;
  const [view, setView] = useState<HabitView>("today");
  const [addOnOpen, setAddOnOpen] = useState(false);

  function openForm() {
    setAddOnOpen(true);
    setView("manage");
  }

  return (
    <div className="w-full max-w-5xl space-y-4">
      <SaveError store={store} />
      <Tabs value={view} onValueChange={(value) => {
          setAddOnOpen(false);
          setView(value as HabitView);
        }}>
        <TabsList className="h-11 w-full sm:h-8 sm:w-fit">
          <TabsTrigger value="today" className="h-full">Today</TabsTrigger>
          <TabsTrigger value="insights" className="h-full">Dashboard</TabsTrigger>
          <TabsTrigger value="manage" className="h-full">Manage</TabsTrigger>
        </TabsList>

        <TabsContent value="today" className="mt-4">
          {now ? <TodayView store={store} today={now.today} time={now.time} onAdd={openForm} /> : <p className="text-sm text-muted-foreground">Loading your schedule…</p>}
        </TabsContent>

        <TabsContent value="insights" className="mt-4">
          {today ? <InsightsView data={store.data} today={today} /> : <p className="text-sm text-muted-foreground">Loading metrics…</p>}
        </TabsContent>

        <TabsContent value="manage" className="mt-4">
          <ManageView store={store} startAdding={addOnOpen} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
