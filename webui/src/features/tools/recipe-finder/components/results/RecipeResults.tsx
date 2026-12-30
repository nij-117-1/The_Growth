// src/features/tools/recipe-finder/components/results/RecipeResults.tsx
/**
 * Renders the What Can I Cook? output: warnings and summary, then one collapsible
 * card per recipe (the first is open), and the items the model saw.
 */
"use client";

import { useState, type FormEvent } from "react";
import { ChevronDown, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import { cn } from "@/lib/utils";
import type { Recipe, RecipeFinderResult } from "../../types";
import { plainStep, recipesToMarkdown } from "../../lib/markdown";
import { addFoodItem, foodListText, removeFoodItem, shoppingList } from "../../lib/food-list";
import { CookMode } from "../cooking/CookMode";
import { FoodSafetyRules } from "../cooking/FoodSafetyRules";
import { MadeIt } from "../cooking/MadeIt";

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
        <span key={`${index}-${item}`} className="max-w-full break-words rounded-md bg-muted px-2.5 py-1 text-sm">
          {item}
        </span>
      ))}
    </div>
  );
}

function RecipeCard({ recipe, index }: { recipe: Recipe; index: number }) {
  return (
    <Card className="py-0">
      <CardContent className="p-0">
      <details className="group" open={index === 0}>
        <summary className="flex min-h-11 cursor-pointer list-none items-start gap-3 rounded-xl p-4 outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
          <div className="min-w-0 flex-1 space-y-2">
            <h2 className="break-words text-base font-semibold leading-snug">
              {index + 1}. {recipe.name}
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary">{recipe.total_time}</Badge>
              <Badge variant="outline" className={cn("capitalize", DIFFICULTY_CLASS[recipe.difficulty])}>
                {recipe.difficulty}
              </Badge>
              <Badge variant="outline">
                {recipe.missing_items.length ? `${recipe.missing_items.length} to buy` : "Nothing to buy"}
              </Badge>
            </div>
          </div>
          <ChevronDown
            aria-hidden
            className="mt-1 h-4 w-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180 motion-reduce:transition-none"
          />
        </summary>
        <div className="space-y-4 px-4 pb-4">
          {recipe.why_it_fits && (
            <div className="text-sm text-muted-foreground">
              <MarkdownContent size="compact" content={recipe.why_it_fits} enableMath={false} listen={false} />
            </div>
          )}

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
                <MarkdownContent size="compact" content={plainStep(step)} enableMath={false} listen={false} />
              </li>
            ))}
          </ol>
        </div>

        {recipe.tips && (
          <div className="space-y-1 border-t pt-4">
            <h3 className="text-sm font-semibold">Tips</h3>
            <div className="text-sm">
              <MarkdownContent size="compact" content={recipe.tips} enableMath={false} listen={false} />
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-start gap-2 border-t pt-4">
          <CookMode name={recipe.name} steps={recipe.steps.map(plainStep)} />
          <MadeIt name={recipe.name} total_time={recipe.total_time} steps={recipe.steps.map(plainStep)} />
        </div>
        </div>
      </details>
      </CardContent>
    </Card>
  );
}

/**
 * The model's reading of the food, editable. Removing a wrong item or adding a missed one and
 * searching again is the fix for a bad photo read. Search again sends only this list, not the photo.
 */
function FoodCheck({
  items: initialItems,
  pantrySummary,
  busy,
  onSearchAgain,
}: {
  items: string[];
  pantrySummary: string;
  busy: boolean;
  onSearchAgain: (items: string[]) => void;
}) {
  const [items, setItems] = useState(initialItems);
  const [draft, setDraft] = useState("");

  const add = (event: FormEvent) => {
    event.preventDefault();
    const next = addFoodItem(items, draft);
    setItems(next);
    if (next.length !== items.length) setDraft("");
  };

  return (
    <section aria-labelledby="food-check-heading" className="space-y-3 rounded-xl border border-border bg-card p-4">
      <div className="space-y-1">
        <h2 id="food-check-heading" className="text-base font-semibold">
          Check what I saw
        </h2>
        <p className="text-sm text-muted-foreground">
          Remove anything wrong and add what I missed, then search again. The photo is not sent again; only this list is.
        </p>
      </div>
      {items.length ? (
        <ul aria-label="Food items" className="flex flex-wrap gap-2">
          {items.map((item, index) => (
            <li
              key={`${index}-${item}`}
              className="flex max-w-full items-center gap-1 rounded-md bg-muted py-0.5 pl-2.5 text-sm"
            >
              <span className="min-w-0 break-words">{item}</span>
              <button
                type="button"
                aria-label={`Remove ${item}`}
                disabled={busy}
                onClick={() => setItems(removeFoodItem(items, index))}
                className="inline-flex size-11 shrink-0 items-center justify-center rounded-md outline-none hover:bg-background focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 lg:size-7"
              >
                <X aria-hidden className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">No items left. Add what you have.</p>
      )}
      <form onSubmit={add} className="flex items-end gap-2">
        <div className="min-w-0 flex-1 space-y-1.5">
          <Label htmlFor="recipe_add_item" className="text-sm font-medium">
            Add a food you have
          </Label>
          <Input
            id="recipe_add_item"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="e.g. lemon"
            disabled={busy}
            className="h-11 lg:h-8"
          />
        </div>
        <Button type="submit" variant="outline" disabled={busy || !draft.trim()} className="h-11 lg:h-8">
          Add
        </Button>
      </form>
      {pantrySummary && (
        <div className="text-sm text-muted-foreground">
          <MarkdownContent size="compact" content={pantrySummary} enableMath={false} listen={false} />
        </div>
      )}
      <Button
        type="button"
        onClick={() => onSearchAgain(items)}
        disabled={busy || items.length === 0}
        className="h-11 w-full lg:h-9"
      >
        Search again with this list
      </Button>
      <p className="text-xs text-muted-foreground">AI-generated. Sends this list and your preferences to an AI model.</p>
    </section>
  );
}

export function RecipeResults({
  result,
  onRegenerate,
  onSearchAgain,
  busy = false,
}: {
  result: RecipeFinderResult;
  onRegenerate?: () => void;
  onSearchAgain?: (items: string[]) => void;
  busy?: boolean;
}) {
  const toBuy = shoppingList(result.recipes);
  return (
    <div className="space-y-4 max-lg:[&_[role=toolbar]_button]:h-11">
      <ResultActions
        filename="what-can-i-cook"
        getText={() => recipesToMarkdown(result)}
        onRegenerate={onRegenerate}
        disabled={busy}
      />
      <p className="text-sm text-muted-foreground sm:text-xs">
        AI-generated. Check times and steps, and that your food is still good. Salt, pepper, oil, water, and basic
        dried spices are assumed.
      </p>
      {result.restrictions_used && (
        <p className="break-words rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm">
          <span className="font-semibold">Asked to respect: {result.restrictions_used}.</span> AI can miss hidden
          ingredients. Check every label before you cook or eat.
        </p>
      )}
      {onSearchAgain && (
        <FoodCheck
          key={result.detected_items.join("|")}
          items={result.detected_items}
          pantrySummary={result.pantry_summary}
          busy={busy}
          onSearchAgain={onSearchAgain}
        />
      )}
      <FoodSafetyRules />
      <MarkdownContent size="compact" content={result.summary} />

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

      {toBuy.length > 0 && (
        <details className="rounded-lg border border-border px-4">
          <summary className="flex min-h-11 cursor-pointer list-none items-center rounded-md py-3 text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
            Shopping list for these recipes ({toBuy.length})
          </summary>
          <div className="space-y-3 pb-4">
            <p className="text-sm text-muted-foreground">Sorted by how many of the recipes need each item.</p>
            <ul aria-label="Shopping list" className="flex flex-wrap gap-2">
              {toBuy.map((entry) => (
                <li key={entry.name} className="max-w-full break-words rounded-md bg-muted px-2.5 py-1 text-sm">
                  {entry.name}
                  {entry.count > 1 && <span className="text-muted-foreground"> · {entry.count} recipes</span>}
                </li>
              ))}
            </ul>
          </div>
        </details>
      )}
      {!onSearchAgain && (
        <details className="rounded-lg border border-border px-4">
          <summary className="cursor-pointer rounded-md py-3 text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring">
            What I can see ({result.detected_items.length})
          </summary>
          <div className="space-y-3 pb-4">
            <Chips items={result.detected_items} empty="No food items were identified." />
            {result.pantry_summary && (
              <div className="text-sm text-muted-foreground">
                <MarkdownContent size="compact" content={result.pantry_summary} enableMath={false} listen={false} />
              </div>
            )}
          </div>
        </details>
      )}
    </div>
  );
}
