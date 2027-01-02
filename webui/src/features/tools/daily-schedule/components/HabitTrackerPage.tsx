// src/features/tools/daily-schedule/components/HabitTrackerPage.tsx
"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useHabitStore, type HabitStore } from "../hooks/useHabitStore";
import { useNow } from "../hooks/useToday";
import { habitViewHref, HABIT_VIEW_LABELS, parseHabitView } from "../lib/views";
import type { HabitData } from "../types";
import type { HabitDraft } from "./HabitForm";
import { InsightsView } from "./InsightsView";
import { ManageView } from "./ManageView";
import { SaveError } from "./SaveError";
import { TodayView } from "./TodayView";
import { WeekView } from "./WeekView";

interface HabitTrackerPageProps {
  initialData: HabitData;
}

// Adopted design (design-lab, 2026-12-30). Differs on purpose: Today leads with a "Next up" card (one tap to finish the next task), Quick add (name and optional time) sits beside the list so a task is added without leaving Today, and saving shows a visible status. Desktop uses a side rail.
// Adopted design (design-lab, 2027-01-03). Differs on purpose: Today, Dashboard and Manage are addresses chosen in the Tasks sidebar (Today is the default), not tabs on the page.
/** Daily Schedule: tick off today's tasks in time order, read the dashboard, or add and edit tasks. */
export function HabitTrackerPage({ initialData }: HabitTrackerPageProps) {
  const store = useHabitStore(initialData);
  const now = useNow();
  const router = useRouter();
  const params = useSearchParams();
  const view = parseHabitView(params.get("view"));
  /** Set when the add form is opened from Today. It makes a new address, so the form does not reopen on a later visit to Manage. */
  const addNonce = params.get("new");
  const [draft, setDraft] = useState<HabitDraft | undefined>(undefined);
  const today = now?.today;

  function openForm(next?: HabitDraft) {
    setDraft(next);
    router.push(`${habitViewHref("manage")}&new=${Date.now()}`);
  }

  return (
    <div className="w-full max-w-5xl space-y-4">
      <SaveError store={store} />
      <div className="flex min-h-5 flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold">{HABIT_VIEW_LABELS[view]}</h2>
        <SaveStatus store={store} />
      </div>

      {view === "today" ? (
        now ? <TodayView store={store} today={now.today} time={now.time} onAdd={openForm} /> : <p className="text-sm text-muted-foreground">Loading your schedule…</p>
      ) : null}

      {view === "week" ? (
        today ? <WeekView data={store.data} today={today} /> : <p className="text-sm text-muted-foreground">Loading your week…</p>
      ) : null}

      {view === "insights" ? (
        today ? <InsightsView data={store.data} today={today} /> : <p className="text-sm text-muted-foreground">Loading metrics…</p>
      ) : null}

      {view === "manage" ? (
        // The key changes with each add request, so the form opens fresh every time.
        <ManageView key={addNonce ?? "list"} store={store} startAdding={addNonce !== null} draft={draft} />
      ) : null}
    </div>
  );
}

/** Quiet status next to the heading: "Saving…" while a change is sent, "Saved" briefly after. Announced politely. */
function SaveStatus({ store }: { store: HabitStore }) {
  const text = store.saving ? "Saving…" : store.saved ? "Saved" : "";
  return (
    <p role="status" className="text-xs text-muted-foreground tabular-nums empty:hidden">
      {text}
    </p>
  );
}
