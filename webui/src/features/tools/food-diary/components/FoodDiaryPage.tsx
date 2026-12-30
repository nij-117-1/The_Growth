// src/features/tools/food-diary/components/FoodDiaryPage.tsx
// Adopted design (design-lab, 2026-12-30). Differs on purpose: desktop uses two fixed columns (today's summary and meals on the left; vitamins and the supplement shelf on the right) with the week as a row below, so there is no gap under the vitamins; "log a recent meal again" sits on the meal list as one tap instead of inside a collapsed panel; the day controls are centred on desktop.
/**
 * Food diary page. Desktop: today (summary and meals) beside vitamins and the shelf, with the
 * week below. Phone: summary, meals, then the details, with one Add meal button fixed at the
 * bottom. Every change goes through a Server Action, and the diary returned by it replaces the
 * one on screen.
 */
"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { localDayKey, localTimeKey, lastDays, shiftDay } from "../lib/days";
import { caloriesByDay, dayTotals } from "../lib/totals";
import { mealsForDay, parseCalorieTarget } from "../lib/records";
import { recentMeals } from "../lib/weekly";
import {
  acceptNoticeAction,
  deleteAllDiaryAction,
  deleteMealAction,
  deleteSupplementAction,
  loadDiaryAction,
  saveMealAction,
  setCalorieTargetAction,
} from "../actions";
import type { DiaryData, MealEntry, SupplementEntry } from "../types";
import { ConsentNotice } from "./ConsentNotice";
import { DaySummary } from "./DaySummary";
import { FoodEntryDialog } from "./FoodEntryDialog";
import { HistoryChart } from "./HistoryChart";
import { MealList } from "./MealList";
import { NutrientPanel } from "./NutrientPanel";
import { SupplementShelf } from "./SupplementShelf";
import { WeekSummary } from "./WeekSummary";
import { useConfirmTap } from "./useConfirmTap";

type DialogState =
  | { session: number; kind: "meal"; meal: MealEntry | null }
  | { session: number; kind: "supplement"; supplement: SupplementEntry | null };

export function FoodDiaryPage() {
  const [diary, setDiary] = useState<DiaryData | null>(null);
  const [today, setToday] = useState<string | null>(null);
  const [day, setDay] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const [loading, startLoad] = useTransition();
  const [pending, startAction] = useTransition();
  const sessionCounter = useRef(0);

  const load = useCallback(() => {
    startLoad(async () => {
      setLoadError(null);
      const deviceDay = localDayKey(new Date());
      const result = await loadDiaryAction(deviceDay);
      if (!result.ok) {
        setLoadError(result.error);
        return;
      }
      setDiary(result.data.diary);
      setDay(result.data.day);
      setToday(deviceDay);
    });
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const runAction = (task: () => Promise<{ ok: true; data: DiaryData } | { ok: false; error: string }>) => {
    setNotice(null);
    startAction(async () => {
      const result = await task();
      if (result.ok) setDiary(result.data);
      else setNotice(result.error);
    });
  };

  const confirmDeleteAll = useConfirmTap(() => runAction(() => deleteAllDiaryAction()));

  if (loadError) {
    return (
      <div className="mx-auto max-w-2xl">
        <div role="alert" className="grid gap-3 rounded-lg border border-destructive/40 p-4 text-sm">
          <p className="text-destructive">{loadError}</p>
          <Button className="min-h-11 justify-self-start lg:min-h-8" variant="outline" onClick={load}>
            Try again
          </Button>
        </div>
      </div>
    );
  }

  if (!diary || !day || !today) {
    return (
      <div className="mx-auto max-w-2xl p-6 text-sm text-muted-foreground" role="status">
        <Loader2 className="mb-2 animate-spin" aria-hidden />
        {loading ? "Loading your food diary…" : "Preparing your food diary…"}
      </div>
    );
  }

  if (!diary.consentAt) {
    return (
      <div className="mx-auto w-full max-w-6xl">
        <ConsentPanel onAgreed={(next) => setDiary(next)} />
      </div>
    );
  }

  const dayMeals = mealsForDay(diary.meals, day);
  const totals = dayTotals(dayMeals, diary.supplements);
  const history = caloriesByDay(diary, lastDays(day, 7));
  const isToday = day === today;
  const dayLabel = `${new Date(`${day}T12:00:00`).toLocaleDateString("en", { weekday: "long", day: "numeric", month: "short" })}${isToday ? " · today" : ""}`;

  const openMeal = (meal: MealEntry | null) => {
    sessionCounter.current += 1;
    setDialog({ session: sessionCounter.current, kind: "meal", meal });
  };
  const openSupplement = (supplement: SupplementEntry | null) => {
    sessionCounter.current += 1;
    setDialog({ session: sessionCounter.current, kind: "supplement", supplement });
  };
  /** Saves a copy of an earlier meal to the day on screen, with the time now. */
  const repeatMeal = (meal: MealEntry) =>
    runAction(async () => {
      const { id: _id, createdAt: _createdAt, ...input } = meal;
      void _id;
      void _createdAt;
      const result = await saveMealAction({ ...input, day, time: localTimeKey(new Date()) });
      return result.ok ? { ok: true, data: result.data.diary } : result;
    });

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-6 pb-28 lg:pb-10">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Food diary</h1>
          <p className="text-sm text-muted-foreground">Log what you eat, then see calories and vitamins for the day and the week.</p>
        </div>
        <Button className="hidden min-h-11 lg:inline-flex lg:min-h-9" onClick={() => openMeal(null)} disabled={pending}>
          Add meal
        </Button>
      </header>

      <nav aria-label="Choose a day" className="flex items-center justify-between gap-2 lg:justify-center">
        <Button variant="outline" className="min-h-11 lg:min-h-8" onClick={() => setDay(shiftDay(day, -1))} aria-label="Previous day">
          <ChevronLeft aria-hidden /> Previous
        </Button>
        {isToday ? null : (
          <Button variant="ghost" className="min-h-11 lg:min-h-8" onClick={() => setDay(today)}>
            Back to today
          </Button>
        )}
        <Button
          variant="outline"
          className="min-h-11 lg:min-h-8"
          onClick={() => setDay(shiftDay(day, 1))}
          disabled={isToday}
          aria-label="Next day"
        >
          Next <ChevronRight aria-hidden />
        </Button>
      </nav>

      {notice ? (
        <p role="alert" className="rounded-lg border border-destructive/40 p-3 text-sm text-destructive">
          {notice}
        </p>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
        <div className="grid gap-6">
          <DaySummary
            totals={totals}
            target={diary.calorieTarget}
            dayLabel={dayLabel}
            mealCount={dayMeals.length}
            busy={pending}
            onSaveTarget={(value, advised) => {
              setNotice(null);
              startAction(async () => {
                let parsed: number | null;
                try {
                  parsed = parseCalorieTarget(value);
                } catch (err) {
                  setNotice(err instanceof Error ? err.message : "Enter a valid target.");
                  return;
                }
                const result = await setCalorieTargetAction(parsed, advised);
                if (result.ok) setDiary(result.data);
                else setNotice(result.error);
              });
            }}
          />

          <MealList
            meals={dayMeals}
            recent={recentMeals(diary.meals)}
            busy={pending}
            onAdd={() => openMeal(null)}
            onEdit={(meal) => openMeal(meal)}
            onDelete={(id) => runAction(() => deleteMealAction(id))}
            onRepeat={repeatMeal}
          />
        </div>

        <div className="grid gap-6">
          <NutrientPanel micronutrients={totals.micronutrients} supplementCount={diary.supplements.length} />

          <SupplementShelf
            supplements={diary.supplements}
            busy={pending}
            onAdd={() => openSupplement(null)}
            onEdit={(s) => openSupplement(s)}
            onDelete={(id) => runAction(() => deleteSupplementAction(id))}
          />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
        <WeekSummary meals={diary.meals} day={day} />
        <HistoryChart days={history} target={diary.calorieTarget} selectedDay={day} onSelect={(d) => setDay(d)} />
      </div>

      <section className="grid gap-2 border-t border-border pt-6 text-sm">
        <h2 className="font-medium">Your data</h2>
        <p className="text-muted-foreground">Delete everything in the food diary: meals, supplements, your target, and the notice you agreed to.</p>
        <Button
          variant={confirmDeleteAll.armed ? "destructive" : "outline"}
          className="min-h-11 justify-self-start lg:min-h-8"
          onClick={confirmDeleteAll.tap}
          disabled={pending}
        >
          {confirmDeleteAll.armed ? "Tap again to delete everything" : "Delete all food diary data"}
        </Button>
      </section>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 p-3 backdrop-blur lg:hidden">
        <Button className="min-h-11 w-full" onClick={() => openMeal(null)} disabled={pending}>
          Add meal
        </Button>
      </div>

      {dialog ? (
        <FoodEntryDialog
          key={dialog.session}
          kind={dialog.kind}
          day={day}
          editingMeal={dialog.kind === "meal" ? dialog.meal : null}
          editingSupplement={dialog.kind === "supplement" ? dialog.supplement : null}
          onClose={() => setDialog(null)}
          onSaved={(saved, savedDay) => {
            setDiary(saved);
            setDay(savedDay);
            setDialog(null);
          }}
        />
      ) : null}
    </div>
  );
}

/** Consent step. Kept separate so the page header and actions stay out of the way until the user agrees. */
function ConsentPanel({ onAgreed }: { onAgreed: (diary: DiaryData) => void }) {
  const [busy, startAgree] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <ConsentNotice
      busy={busy}
      error={error}
      onAgree={() => {
        setError(null);
        startAgree(async () => {
          const result = await acceptNoticeAction();
          if (result.ok) onAgreed(result.data);
          else setError(result.error);
        });
      }}
    />
  );
}
