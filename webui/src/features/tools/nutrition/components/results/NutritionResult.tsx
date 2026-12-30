// src/features/tools/nutrition/components/results/NutritionResult.tsx
/**
 * Renders the Vitamin & Nutrition Checker output: how reliable it is, a 1-5 score,
 * summary, allergens and cautions, then foods, a nutrient table, highlights, and gaps.
 */
"use client";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import { cn } from "@/lib/utils";
import type { Nutrient, NutritionAnalysis } from "../../types";
import { nutritionToMarkdown } from "../../lib/to-markdown";
import { nutritionGlance } from "../../lib/glance";

const SCORE_INFO: Record<number, { description: string; className: string }> = {
  1: {
    description: "Mostly ultra-processed or nutrient-poor",
    className: "bg-red-500/15 text-red-700 dark:text-red-400 border-red-500/30",
  },
  2: {
    description: "High in sugar, sodium, or fat with little nutrition",
    className: "bg-orange-500/15 text-orange-800 dark:text-orange-400 border-orange-500/30",
  },
  3: {
    description: "Mixed: some useful nutrients, some to limit",
    className: "bg-yellow-500/15 text-yellow-800 dark:text-yellow-400 border-yellow-500/30",
  },
  4: {
    description: "Mostly whole foods with good nutrient density",
    className: "bg-lime-500/15 text-lime-800 dark:text-lime-400 border-lime-500/30",
  },
  5: {
    description: "Nutrient-dense whole foods",
    className: "bg-green-500/15 text-green-800 dark:text-green-400 border-green-500/30",
  },
};

const CATEGORY_ORDER: { key: Nutrient["category"]; label: string }[] = [
  { key: "macronutrient", label: "Macronutrients" },
  { key: "vitamin", label: "Vitamins" },
  { key: "mineral", label: "Minerals" },
  { key: "other", label: "Other" },
];

const STATUS_CLASS: Record<Nutrient["status"], string> = {
  low: "border-amber-500/40 text-amber-700 dark:text-amber-400",
  adequate: "border-emerald-500/40 text-emerald-700 dark:text-emerald-400",
  high: "border-red-500/40 text-red-600 dark:text-red-400",
  unknown: "text-muted-foreground",
};

function List({ title, items, empty }: { title: string; items: string[]; empty?: string }) {
  return (
    <div className="space-y-2">
      <h2 className="text-sm font-semibold">{title}</h2>
      {items.length ? (
        <ul className="list-disc space-y-1 pl-5 text-sm">
          {items.map((item, index) => (
            <li key={`${index}-${item}`} className="break-words">
              <MarkdownContent size="compact" content={item} enableMath={false} listen={false} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">{empty ?? "Nothing to report."}</p>
      )}
    </div>
  );
}

interface NutritionResultProps {
  result: NutritionAnalysis;
  /** Re-runs the check on the same photo or foods. Omit when there is nothing to re-run. */
  onRegenerate?: () => void;
  regenerating?: boolean;
}

export function NutritionResult({ result, onRegenerate, regenerating = false }: NutritionResultProps) {
  const score = SCORE_INFO[result.health_score] ?? SCORE_INFO[3];
  const glance = nutritionGlance(result);

  return (
    <div className="space-y-4 max-lg:[&_[role=toolbar]_button]:h-11">
      <ResultActions
        getText={() => nutritionToMarkdown(result)}
        filename="nutrition-check"
        onRegenerate={onRegenerate}
        disabled={regenerating}
      />
    <Card className="max-sm:py-0">
      <CardContent className="space-y-6 p-5 max-sm:p-4">
        <div className="space-y-1 rounded-md bg-muted px-3 py-2 text-sm">
          <p className="font-medium">
            {result.basis === "label" ? "AI reading of your label" : "AI-generated estimate"}
          </p>
          <p className="text-muted-foreground">
            {result.basis === "label"
              ? "Values were read from the label and can be misread. "
              : result.basis === "mixed"
                ? "Some values were read from a label, others are typical estimates. "
                : "Real amounts vary with recipe, brand, and portion. "}
            General information, not medical advice.
          </p>
          {result.portion_assumed && <p className="break-words">Amounts are for: {result.portion_assumed}</p>}
        </div>

        <section aria-label="At a glance" className="space-y-4 rounded-lg border p-4">
          <div className="flex flex-wrap items-center gap-3">
            <span className={cn("rounded-full border px-3 py-1 text-sm font-semibold", score.className)}>
              Health score {result.health_score} / 5
            </span>
            <span className="text-sm text-muted-foreground">{score.description}</span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="min-w-0 space-y-2">
              <h2 className="text-sm font-semibold">Top gaps for your goal</h2>
              {glance.gaps.length ? (
                <ul className="list-disc space-y-1 pl-5 text-sm">
                  {glance.gaps.map((gap) => (
                    <li key={gap} className="break-words">{gap}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">No obvious gaps for this goal.</p>
              )}
            </div>
            <div className="min-w-0 space-y-2">
              <h2 className="text-sm font-semibold">Flagged as high</h2>
              {glance.limit.length ? (
                <ul className="list-disc space-y-1 pl-5 text-sm">
                  {glance.limit.map((item) => (
                    <li key={item} className="break-words">{item}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">Nothing flagged as high.</p>
              )}
            </div>
          </div>
        </section>

        <div className="space-y-2">
          <h2 className="text-sm font-semibold">Summary</h2>
          <MarkdownContent size="compact" content={result.summary} />
        </div>

        {result.allergens && (
          <List
            title="Allergens"
            items={result.allergens}
            empty="None spotted. This does not mean there are none: check the packaging."
          />
        )}

        {result.cautions.length > 0 && <List title="Cautions" items={result.cautions} />}

        <div className="space-y-2">
          <h2 className="text-sm font-semibold">Foods checked</h2>
          {result.items_checked.length ? (
            <div className="flex flex-wrap gap-2">
              {result.items_checked.map((item) => (
                <span key={item} className="max-w-full break-words rounded-md bg-muted px-2.5 py-1 text-sm">
                  {item}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No foods were identified.</p>
          )}
        </div>

        <div className="space-y-3">
          <h2 className="text-sm font-semibold">Nutrients</h2>
          {result.nutrients.length ? (
            CATEGORY_ORDER.map(({ key, label }) => {
              const rows = result.nutrients.filter((nutrient) => nutrient.category === key);
              if (!rows.length) return null;
              return (
                <div key={key} className="space-y-1.5">
                  <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
                  <ul className="divide-y rounded-md border sm:hidden" aria-label={`${label} nutrients`}>
                    {rows.map((nutrient, index) => (
                      <li key={`${key}-${index}`} className="space-y-1 px-3 py-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="min-w-0 break-words text-sm font-medium">{nutrient.name}</span>
                          <Badge variant="outline" className={cn("shrink-0 capitalize", STATUS_CLASS[nutrient.status])}>
                            {nutrient.status}
                          </Badge>
                        </div>
                        <p className="text-sm tabular-nums text-muted-foreground">
                          {nutrient.amount}
                          <span className="mx-1.5" aria-hidden>
                            ·
                          </span>
                          <span className="inline-block">% Daily Value: {nutrient.percent_daily_value}</span>
                        </p>
                      </li>
                    ))}
                  </ul>
                  <div className="hidden overflow-x-auto rounded-md border sm:block">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Nutrient</TableHead>
                          <TableHead>Amount</TableHead>
                          <TableHead>% Daily Value</TableHead>
                          <TableHead>Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {rows.map((nutrient, index) => (
                          <TableRow key={`${key}-${index}`}>
                            <TableCell className="font-medium">{nutrient.name}</TableCell>
                            <TableCell className="tabular-nums">{nutrient.amount}</TableCell>
                            <TableCell className="tabular-nums">{nutrient.percent_daily_value}</TableCell>
                            <TableCell>
                              <Badge variant="outline" className={cn("capitalize", STATUS_CLASS[nutrient.status])}>
                                {nutrient.status}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              );
            })
          ) : (
            <p className="text-sm text-muted-foreground">No nutrient values could be estimated.</p>
          )}
        </div>

        <div className="grid gap-6 border-t pt-5 md:grid-cols-2">
          <List title="Vitamin highlights" items={result.vitamin_highlights} empty="No standout vitamins or minerals." />
          <List title="Likely gaps" items={result.likely_gaps} empty="No obvious gaps for this goal." />
        </div>

      </CardContent>
    </Card>
    </div>
  );
}
