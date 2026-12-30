/** This week's plain notes. Shows progress towards the first note until three days are logged. */
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { MealEntry } from "../types";
import { weekNotes } from "../lib/weekly";

export function WeekSummary({ meals, day }: { meals: MealEntry[]; day: string }) {
  const { days, notes } = weekNotes(meals, day);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Your week</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-3 text-sm">
        {days < 3 ? (
          <p className="text-muted-foreground">
            {days} of 3 days logged in the last week. Log food on 3 days to see a short note here.
          </p>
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
      </CardContent>
    </Card>
  );
}
