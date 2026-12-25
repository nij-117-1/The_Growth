/** This week's plain notes, and one-tap repeat of recent meals. */
"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { MealEntry } from "../types";
import { recentMeals, weekNotes } from "../lib/weekly";

export function WeekSummary({ meals, day, busy, onAgain }: { meals: MealEntry[]; day: string; busy: boolean; onAgain: (meal: MealEntry) => void }) {
  const { days, notes } = weekNotes(meals, day);
  const recent = recentMeals(meals);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Your week</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-3 text-sm">
        {days < 3 ? (
          <p className="text-muted-foreground">Log food on 3 days to see a short note here.</p>
        ) : notes.length ? (
          <ul className="list-disc space-y-1 pl-5">
            {notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        ) : (
          <p>Nothing stands out in the last 7 days.</p>
        )}
        <p className="text-xs text-muted-foreground">
          Rough, from what you logged. Missed meals change it. Vitamin percentages use one adult reference value, so they are less right for under 18s.
        </p>
        {recent.length > 0 && (
          <details>
            <summary className="min-h-11 cursor-pointer py-2 font-medium">Add a recent meal again</summary>
            <ul className="grid gap-1">
              {recent.map((meal) => (
                <li key={meal.id}>
                  <Button variant="outline" className="h-auto min-h-11 w-full justify-start whitespace-normal text-left" disabled={busy} onClick={() => onAgain(meal)}>
                    {meal.name} ({Math.round(meal.calories_kcal)} kcal)
                  </Button>
                </li>
              ))}
            </ul>
          </details>
        )}
      </CardContent>
    </Card>
  );
}
