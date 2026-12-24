// src/features/tools/recipe-finder/components/results/RecipeResults.tsx
/**
 * Renders the What Can I Cook? output: the summary, the items the model saw,
 * and one card per recipe with what you have, what to buy, and the steps.
 */
"use client";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import { cn } from "@/lib/utils";
import type { Recipe, RecipeFinderResult } from "../../types";
import { recipesToMarkdown } from "../../lib/markdown";

// Theme tokens only. The label text carries the difficulty, so colour is not the only signal.
const DIFFICULTY_CLASS: Record<Recipe["difficulty"], string> = {
  easy: "border-primary/40 text-primary",
  medium: "border-border text-muted-foreground",
  hard: "border-destructive/40 text-destructive",
};

function Chips({ items, empty }: { items: string[]; empty: string }) {
  if (!items.length) return <p className="text-sm text-muted-foreground">{empty}</p>;
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((item, index) => (
        <span key={`${index}-${item}`} className="rounded-md bg-muted px-2.5 py-1 text-sm">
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
          <h2 className="text-lg font-semibold leading-snug">
            {index + 1}. {recipe.name}
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary">{recipe.total_time}</Badge>
            <Badge variant="outline" className={cn("capitalize", DIFFICULTY_CLASS[recipe.difficulty])}>
              {recipe.difficulty}
            </Badge>
          </div>
          {recipe.why_it_fits && (
            <div className="text-sm text-muted-foreground">
              <MarkdownContent content={recipe.why_it_fits} enableMath={false} listen={false} />
            </div>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <h3 className="text-sm font-semibold">From your items</h3>
            <Chips items={recipe.uses_from_your_items} empty="None listed." />
          </div>
          <div className="space-y-2">
            <h3 className="text-sm font-semibold">To buy</h3>
            <Chips items={recipe.missing_items} empty="Nothing extra needed." />
          </div>
        </div>

        <div className="space-y-2 border-t pt-4">
          <h3 className="text-sm font-semibold">Steps</h3>
          <ol className="list-decimal space-y-2 pl-5 text-sm">
            {recipe.steps.map((step, stepIndex) => (
              <li key={`${stepIndex}-${step.slice(0, 24)}`}>
                <MarkdownContent content={step} enableMath={false} listen={false} />
              </li>
            ))}
          </ol>
        </div>

        {recipe.tips && (
          <div className="space-y-1 border-t pt-4">
            <h3 className="text-sm font-semibold">Tips</h3>
            <div className="text-sm">
              <MarkdownContent content={recipe.tips} enableMath={false} listen={false} />
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function RecipeResults({
  result,
  onRegenerate,
  busy = false,
}: {
  result: RecipeFinderResult;
  onRegenerate?: () => void;
  busy?: boolean;
}) {
  return (
    <div className="space-y-4">
      <ResultActions
        filename="what-can-i-cook"
        getText={() => recipesToMarkdown(result)}
        onRegenerate={onRegenerate}
        disabled={busy}
      />
      <p className="text-xs text-muted-foreground">
        AI-generated. Check ingredients, times, and steps before you rely on them.
      </p>
      <Card>
        <CardContent className="space-y-4 p-5">
          <div className="space-y-2">
            <h2 className="text-sm font-semibold">What I can see</h2>
            <Chips items={result.detected_items} empty="No food items were identified." />
          </div>
          {result.pantry_summary && (
            <div className="text-sm text-muted-foreground">
              <MarkdownContent content={result.pantry_summary} enableMath={false} listen={false} />
            </div>
          )}
          <div className="space-y-2 border-t pt-4">
            <h2 className="text-sm font-semibold">Summary</h2>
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
