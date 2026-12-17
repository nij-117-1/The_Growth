// src/features/tools/recipe-finder/components/results/RecipeResults.tsx
/**
 * Renders the What Can I Cook? output: the summary, the items the model saw,
 * and one card per recipe with what you have, what to buy, and the steps.
 */
"use client";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { cn } from "@/lib/utils";
import type { Recipe, RecipeFinderResult } from "../../types";

const DIFFICULTY_CLASS: Record<Recipe["difficulty"], string> = {
  easy: "border-green-500/40 text-green-700 dark:text-green-400",
  medium: "border-yellow-500/40 text-yellow-700 dark:text-yellow-400",
  hard: "border-red-500/40 text-red-600 dark:text-red-400",
};

function Chips({ items, empty }: { items: string[]; empty: string }) {
  if (!items.length) return <p className="text-sm text-muted-foreground">{empty}</p>;
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((item) => (
        <span key={item} className="rounded-md bg-muted px-2.5 py-1 text-sm">
          {item}
        </span>
      ))}
    </div>
  );
}

function RecipeCard({ recipe, index }: { recipe: Recipe; index: number }) {
  return (
    <Card>
      <CardContent className="space-y-4 p-5">
        <div className="space-y-2">
          <h3 className="text-lg font-semibold leading-snug">
            {index + 1}. {recipe.name}
          </h3>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary">{recipe.total_time}</Badge>
            <Badge variant="outline" className={cn("capitalize", DIFFICULTY_CLASS[recipe.difficulty])}>
              {recipe.difficulty}
            </Badge>
          </div>
          {recipe.why_it_fits && <p className="text-sm text-muted-foreground">{recipe.why_it_fits}</p>}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <h4 className="text-sm font-semibold">From your items</h4>
            <Chips items={recipe.uses_from_your_items} empty="None listed." />
          </div>
          <div className="space-y-2">
            <h4 className="text-sm font-semibold">To buy</h4>
            <Chips items={recipe.missing_items} empty="Nothing extra needed." />
          </div>
        </div>

        <div className="space-y-2 border-t pt-4">
          <h4 className="text-sm font-semibold">Steps</h4>
          <ol className="list-decimal space-y-2 pl-5 text-sm">
            {recipe.steps.map((step, stepIndex) => (
              <li key={`${stepIndex}-${step.slice(0, 24)}`}>{step}</li>
            ))}
          </ol>
        </div>

        {recipe.tips && (
          <div className="space-y-1 border-t pt-4">
            <h4 className="text-sm font-semibold">Tips</h4>
            <p className="text-sm">{recipe.tips}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function RecipeResults({ result }: { result: RecipeFinderResult }) {
  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="space-y-4 p-5">
          <div className="space-y-2">
            <h3 className="text-sm font-semibold">What I can see</h3>
            <Chips items={result.detected_items} empty="No food items were identified." />
          </div>
          {result.pantry_summary && <p className="text-sm text-muted-foreground">{result.pantry_summary}</p>}
          <div className="space-y-2 border-t pt-4">
            <h3 className="text-sm font-semibold">Summary</h3>
            <MarkdownContent content={result.summary} />
          </div>
        </CardContent>
      </Card>

      {result.recipes.length ? (
        result.recipes.map((recipe, index) => (
          <RecipeCard key={`${index}-${recipe.name}`} recipe={recipe} index={index} />
        ))
      ) : (
        <Card className="border-dashed">
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            No recipes fit these items yet. Add a few more ingredients or relax a preference.
          </CardContent>
        </Card>
      )}
    </div>
  );
}
