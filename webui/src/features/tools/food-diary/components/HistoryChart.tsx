// src/features/tools/food-diary/components/HistoryChart.tsx
/** Calories for the last seven days. Plain bars with text values, so it reads without colour. */
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface HistoryChartProps {
  days: { day: string; calories_kcal: number }[];
  target: number | null;
  /** The selected day, highlighted. */
  selectedDay: string;
  onSelect: (day: string) => void;
}

export function HistoryChart({ days, target, selectedDay, onSelect }: HistoryChartProps) {
  const logged = days.filter((d) => d.calories_kcal > 0);
  const scale = Math.max(target ?? 0, ...days.map((d) => d.calories_kcal), 1);
  const average = logged.length ? Math.round(logged.reduce((t, d) => t + d.calories_kcal, 0) / logged.length) : null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Last 7 days</CardTitle>
        <CardDescription>
          {average === null ? "No days logged yet." : `Average ${average.toLocaleString("en")} kcal on the ${logged.length} day${logged.length === 1 ? "" : "s"} you logged.`}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ol className="grid grid-cols-7 items-end gap-2" style={{ minHeight: 140 }}>
          {days.map((d) => {
            const height = Math.max(4, Math.round((d.calories_kcal / scale) * 120));
            const weekday = new Date(`${d.day}T12:00:00`).toLocaleDateString("en", { weekday: "short" });
            const selected = d.day === selectedDay;
            return (
              <li key={d.day} className="grid justify-items-center gap-1">
                <span className="text-[11px] tabular-nums text-muted-foreground">{d.calories_kcal > 0 ? d.calories_kcal : "–"}</span>
                <button
                  type="button"
                  onClick={() => onSelect(d.day)}
                  aria-label={`${weekday} ${d.day}: ${d.calories_kcal} kcal`}
                  aria-pressed={selected}
                  className={`w-full min-h-11 rounded-md transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none ${selected ? "bg-primary/15" : "hover:bg-muted"}`}
                >
                  <span
                    className={`mx-auto block w-full max-w-8 rounded-t-md ${selected ? "bg-primary" : "bg-primary/50"}`}
                    style={{ height }}
                    aria-hidden
                  />
                </button>
                <span className={`text-xs ${selected ? "font-medium" : "text-muted-foreground"}`}>{weekday}</span>
              </li>
            );
          })}
        </ol>
        {target ? (
          <p className="mt-3 text-xs text-muted-foreground">Target: {target.toLocaleString("en")} kcal</p>
        ) : null}
      </CardContent>
    </Card>
  );
}
