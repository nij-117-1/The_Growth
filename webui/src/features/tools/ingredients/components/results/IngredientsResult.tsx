// src/features/tools/ingredients/components/results/IngredientsResult.tsx
/**
 * Renders the Ingredients Checker output, most important first: a one-line answer,
 * the health level, matches to avoid and allergens, what is uncertain, the reasons,
 * and then the full ingredient list in a collapsed section.
 */
"use client";

import { AlertTriangle, CheckCircle2, HelpCircle, ShieldAlert, type LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { cn } from "@/lib/utils";
import { resultHeadline, type HeadlineTone } from "../../lib/headline";
import type { HealthLevel, IngredientAnalysisResponse } from "../../types";

const HEALTH_LEVEL_INFO: Record<
  HealthLevel,
  { label: string; description: string; className: string }
> = {
  1: {
    label: "1 / 5",
    description: "Ultra-processed / harmful additives (avoid)",
    className: "bg-red-500/15 text-red-700 dark:text-red-400 border-red-500/30",
  },
  2: {
    label: "2 / 5",
    description: "High sugar/sodium or artificial preservatives",
    className: "bg-orange-500/15 text-orange-700 dark:text-orange-400 border-orange-500/30",
  },
  3: {
    label: "3 / 5",
    description: "Moderately processed but generally safe",
    className: "bg-yellow-500/15 text-yellow-700 dark:text-yellow-400 border-yellow-500/30",
  },
  4: {
    label: "4 / 5",
    description: "Whole foods with minimal processing",
    className: "bg-lime-500/15 text-lime-700 dark:text-lime-400 border-lime-500/30",
  },
  5: {
    label: "5 / 5",
    description: "Organic / pure / highly nutritious (excellent)",
    className: "bg-green-500/15 text-green-700 dark:text-green-400 border-green-500/30",
  },
};

function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="list-disc space-y-1 pl-5 text-sm">
      {items.map((item, index) => (
        <li key={`${index}-${item}`} className="break-words">
          <MarkdownContent size="compact" content={item} enableMath={false} listen={false} />
        </li>
      ))}
    </ul>
  );
}

const HEADLINE_STYLE: Record<HeadlineTone, { className: string; icon: LucideIcon }> = {
  avoid: { className: "border-destructive/40 bg-destructive/5 text-destructive", icon: ShieldAlert },
  caution: { className: "border-border bg-muted text-foreground", icon: AlertTriangle },
  neutral: { className: "border-border bg-card text-foreground", icon: CheckCircle2 },
  unknown: { className: "border-dashed border-border bg-muted/50 text-muted-foreground", icon: HelpCircle },
};

export function IngredientsResult({ result }: { result: IngredientAnalysisResponse }) {
  const levelInfo = HEALTH_LEVEL_INFO[result.health_level];
  const count = result.extracted_ingredients.length;
  const matches = result.avoid_matches ?? [];
  const headline = resultHeadline(result);
  const headlineStyle = HEADLINE_STYLE[headline.tone];
  const HeadlineIcon = headlineStyle.icon;

  return (
    <Card className="max-sm:py-0">
      <CardContent className="space-y-5 p-5 max-sm:p-4">
        {/* The answer first, so the person does not have to read every section to decide. */}
        <p
          className={cn(
            "flex items-start gap-3 rounded-lg border p-3 text-base font-semibold break-words",
            headlineStyle.className
          )}
        >
          <HeadlineIcon className="mt-0.5 size-5 shrink-0" aria-hidden />
          <span className="min-w-0">{headline.text}</span>
        </p>

        <p className="text-sm text-muted-foreground sm:text-xs">
          AI-generated estimate, not medical advice. It can misread or miss things: check the label yourself,
          especially for allergens.
        </p>

        {count === 0 ? (
          <p className="text-sm font-medium">
            No ingredients could be read, so there is no score. Try a sharper, closer photo or type the list.
          </p>
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <span className={cn("rounded-full border px-3 py-1 text-sm font-semibold", levelInfo.className)}>
              Health level {levelInfo.label}
            </span>
            <span className="text-sm text-muted-foreground">{levelInfo.description}</span>
          </div>
        )}

        {result.checked_for &&
          (matches.length ? (
            <div className="space-y-2 rounded-lg border border-destructive/40 bg-destructive/5 p-3">
              <h2 className="break-words text-sm font-semibold text-destructive">
                Found something you avoid ({result.checked_for})
              </h2>
              <Bullets items={matches} />
            </div>
          ) : (
            <p className="break-words rounded-lg border border-border p-3 text-sm">
              <span className="font-semibold">No match spotted for: {result.checked_for}.</span> This is not a
              guarantee. Read the label.
            </p>
          ))}

        {result.allergens && count > 0 && (
          <div className="space-y-2">
            <h2 className="text-sm font-semibold">Allergens</h2>
            {result.allergens.length ? (
              <Bullets items={result.allergens} />
            ) : (
              <p className="text-sm text-muted-foreground">None spotted. This does not mean there are none.</p>
            )}
          </div>
        )}

        {result.uncertainty && (
          <div className="space-y-1">
            <h2 className="text-sm font-semibold">Not certain</h2>
            <MarkdownContent size="compact" content={result.uncertainty} enableMath={false} listen={false} />
          </div>
        )}

        {result.risk_factors.length > 0 && (
          <div className="space-y-2">
            <h2 className="text-sm font-semibold">Risk factors</h2>
            <Bullets items={result.risk_factors} />
          </div>
        )}

        <div className="space-y-2 border-t pt-4">
          <h2 className="text-sm font-semibold">Why this score</h2>
          <MarkdownContent size="compact" content={result.summary_analysis} />
        </div>

        {count > 0 && (
          <details className="border-t pt-2">
            <summary className="cursor-pointer rounded-md py-3 text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring">
              Ingredients read ({count})
            </summary>
            <ul className="flex flex-wrap gap-2 pt-1">
              {result.extracted_ingredients.map((ingredient, index) => (
                <li key={`${index}-${ingredient}`} className="max-w-full break-words rounded-md bg-muted px-2.5 py-1 text-sm">
                  {ingredient}
                </li>
              ))}
            </ul>
          </details>
        )}
      </CardContent>
    </Card>
  );
}
