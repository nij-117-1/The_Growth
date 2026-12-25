// src/features/tools/food-diary/components/NutrientPanel.tsx
/** Vitamins and minerals for the day. Low ones come first; the full list is collapsed on phones. */
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { LOW_DV_PERCENT, lowNutrients } from "../lib/totals";
import type { DayMicronutrient } from "../types";

const SHOW_FIRST = 4;

export function NutrientPanel({ micronutrients, supplementCount }: { micronutrients: DayMicronutrient[]; supplementCount: number }) {
  const withDv = micronutrients.filter((n) => n.percent_dv !== null);
  const low = lowNutrients(micronutrients);
  const rest = withDv.filter((n) => !low.includes(n));
  const unknown = micronutrients.filter((n) => n.percent_dv === null);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Vitamins and minerals</CardTitle>
        <CardDescription>
          {micronutrients.length === 0
            ? "Nothing logged yet. Add a meal or a supplement to see them here."
            : `Shown as a share of the daily value, counted so far today${supplementCount ? `, including ${supplementCount} supplement${supplementCount === 1 ? "" : "s"}` : ""}.`}
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        {low.length > 0 ? (
          <section aria-labelledby="low-heading" className="grid gap-2">
            <h3 id="low-heading" className="text-sm font-medium">
              Still low so far
            </h3>
            <ul className="grid gap-2">
              {low.slice(0, SHOW_FIRST).map((n) => (
                <NutrientRow key={`${n.name}-${n.unit}`} item={n} />
              ))}
            </ul>
            <p className="text-xs text-muted-foreground">
              Below {LOW_DV_PERCENT}% of the daily value. Later meals can still close the gap.
            </p>
          </section>
        ) : withDv.length > 0 ? (
          <p className="text-sm text-muted-foreground">Nothing is low so far. Good progress.</p>
        ) : null}

        {micronutrients.length > 0 ? (
          <details className="rounded-lg border border-border p-3">
            <summary className="cursor-pointer text-sm font-medium">All nutrients ({micronutrients.length})</summary>
            <ul className="mt-3 grid gap-2">
              {[...low.slice(SHOW_FIRST), ...rest].map((n) => (
                <NutrientRow key={`${n.name}-${n.unit}`} item={n} />
              ))}
              {unknown.map((n) => (
                <li key={`${n.name}-${n.unit}`} className="flex justify-between text-sm">
                  <span>{n.name}</span>
                  <span className="tabular-nums text-muted-foreground">
                    {n.amount} {n.unit} · no daily value
                  </span>
                </li>
              ))}
            </ul>
          </details>
        ) : null}

        <p className="text-xs text-muted-foreground">
          General information from estimates and labels, not medical advice. Talk to a clinician before you change supplements.
        </p>
      </CardContent>
    </Card>
  );
}

function NutrientRow({ item }: { item: DayMicronutrient }) {
  const pct = item.percent_dv ?? 0;
  return (
    <li className="grid gap-1">
      <div className="flex justify-between gap-3 text-sm">
        <span>{item.name}</span>
        <span className="tabular-nums text-muted-foreground">
          {item.amount} {item.unit}
          {item.percent_dv !== null ? ` · ${item.percent_dv}%` : ""}
        </span>
      </div>
      {item.percent_dv !== null ? (
        <Progress value={Math.min(100, pct)} aria-label={`${item.name}: ${item.percent_dv}% of the daily value`} />
      ) : null}
    </li>
  );
}
