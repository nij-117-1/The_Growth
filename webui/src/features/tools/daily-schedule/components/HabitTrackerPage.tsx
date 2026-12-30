// src/features/tools/daily-schedule/components/HabitTrackerPage.tsx
"use client";

import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useHabitStore, type HabitStore } from "../hooks/useHabitStore";
import { useNow } from "../hooks/useToday";
import type { HabitData, HabitView } from "../types";
import type { HabitDraft } from "./HabitForm";
import { InsightsView } from "./InsightsView";
import { ManageView } from "./ManageView";
import { SaveError } from "./SaveError";
import { TodayView } from "./TodayView";

interface HabitTrackerPageProps {
  initialData: HabitData;
}

// Adopted design (design-lab, 2026-12-30). Differs on purpose: Today leads with a "Next up" card (one tap to finish the next task), Quick add (name and optional time) sits beside the list so a task is added without leaving Today, and saving shows a visible status. Desktop uses a side rail. Dashboard and Manage are unchanged.
/** Daily Schedule: tick off today's tasks in time order, read the dashboard, or add and edit tasks. */
export function HabitTrackerPage({ initialData }: HabitTrackerPageProps) {
  const store = useHabitStore(initialData);
  const now = useNow();
  const today = now?.today;
  const [view, setView] = useState<HabitView>("today");
  const [addOnOpen, setAddOnOpen] = useState(false);
  const [draft, setDraft] = useState<HabitDraft | undefined>(undefined);

  function openForm(next?: HabitDraft) {
    setDraft(next);
    setAddOnOpen(true);
    setView("manage");
  }

  return (
    <div className="w-full max-w-5xl space-y-4">
      <SaveError store={store} />
      <Tabs
        value={view}
        onValueChange={(value) => {
          setAddOnOpen(false);
          setDraft(undefined);
          setView(value as HabitView);
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <TabsList className="h-11 w-full sm:h-8 sm:w-fit">
            <TabsTrigger value="today" className="h-full">Today</TabsTrigger>
            <TabsTrigger value="insights" className="h-full">Dashboard</TabsTrigger>
            <TabsTrigger value="manage" className="h-full">Manage</TabsTrigger>
          </TabsList>
          <SaveStatus store={store} />
        </div>

        <TabsContent value="today" className="mt-4">
          {now ? <TodayView store={store} today={now.today} time={now.time} onAdd={openForm} /> : <p className="text-sm text-muted-foreground">Loading your schedule…</p>}
        </TabsContent>

        <TabsContent value="insights" className="mt-4">
          {today ? <InsightsView data={store.data} today={today} /> : <p className="text-sm text-muted-foreground">Loading metrics…</p>}
        </TabsContent>

        <TabsContent value="manage" className="mt-4">
          <ManageView store={store} startAdding={addOnOpen} draft={draft} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

/** Quiet status next to the tabs: "Saving…" while a change is sent, "Saved" briefly after. Announced politely. */
function SaveStatus({ store }: { store: HabitStore }) {
  const text = store.saving ? "Saving…" : store.saved ? "Saved" : "";
  return (
    <p role="status" className="text-xs text-muted-foreground tabular-nums empty:hidden">
      {text}
    </p>
  );
}
