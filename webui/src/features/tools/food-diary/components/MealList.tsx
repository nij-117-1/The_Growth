// src/features/tools/food-diary/components/MealList.tsx
/**
 * The day's meals. Edit opens the review step. Delete needs a second tap. Empty shows a real
 * example. Under the list, recent meals can be logged again to this day in one tap.
 */
"use client";

import { Pencil, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useConfirmTap } from "./useConfirmTap";
import type { MealEntry } from "../types";

const REPEAT_SHOWN = 3;

interface MealListProps {
  meals: MealEntry[];
  /** Newest meal of each name, from earlier days too. */
  recent: MealEntry[];
  busy: boolean;
  onAdd: () => void;
  onEdit: (meal: MealEntry) => void;
  onDelete: (id: string) => void;
  onRepeat: (meal: MealEntry) => void;
}

export function MealList({ meals, recent, busy, onAdd, onEdit, onDelete, onRepeat }: MealListProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Meals</CardTitle>
        <CardDescription>{meals.length === 0 ? "Add what you eat, one meal at a time." : `${meals.length} logged`}</CardDescription>
      </CardHeader>
      <CardContent>
        {meals.length === 0 ? (
          <div className="grid gap-3 rounded-lg border border-dashed border-border p-4 text-sm">
            <p className="font-medium">For example</p>
            <div className="flex justify-between gap-3">
              <span>Breakfast: 2 eggs, 1 slice toast</span>
              <span className="tabular-nums text-muted-foreground">~380 kcal</span>
            </div>
            <p className="text-muted-foreground">Photograph your plate or type it. You check the numbers before they are saved.</p>
            <Button className="min-h-11 justify-self-start lg:min-h-8" onClick={onAdd} disabled={busy}>
              Add your first meal
            </Button>
          </div>
        ) : (
          <ul className="grid gap-3">
            {meals.map((meal) => (
              <MealRow key={meal.id} meal={meal} busy={busy} onEdit={onEdit} onDelete={onDelete} />
            ))}
          </ul>
        )}

        {recent.length > 0 ? (
          <div className="grid gap-2 border-t border-border pt-4">
            <p className="text-sm font-medium">Log a recent meal again</p>
            <ul className="grid gap-2">
              {recent.slice(0, REPEAT_SHOWN).map((meal) => (
                <li key={meal.id}>
                  <Button
                    variant="outline"
                    className="h-auto min-h-11 w-full justify-start whitespace-normal text-left lg:min-h-9"
                    disabled={busy}
                    onClick={() => onRepeat(meal)}
                  >
                    <span className="min-w-0 break-words">{meal.name}</span>
                    <span className="ml-auto shrink-0 tabular-nums text-muted-foreground">{Math.round(meal.calories_kcal)} kcal</span>
                  </Button>
                </li>
              ))}
            </ul>
            <p className="text-xs text-muted-foreground">Adds a copy to the day you are viewing, at the time now. Change it afterwards with Edit.</p>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

function MealRow({ meal, busy, onEdit, onDelete }: { meal: MealEntry; busy: boolean; onEdit: (m: MealEntry) => void; onDelete: (id: string) => void }) {
  const confirm = useConfirmTap(() => onDelete(meal.id));
  return (
    <li className="grid gap-2 rounded-lg border border-border p-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground tabular-nums">{meal.time}</p>
          <p className="font-medium break-words">{meal.name}</p>
          {meal.portion_assumed ? <p className="text-sm text-muted-foreground">{meal.portion_assumed}</p> : null}
        </div>
        <p className="shrink-0 text-right text-lg font-semibold tabular-nums">
          {meal.calories_kcal.toLocaleString("en")}
          <span className="ml-1 text-xs font-normal text-muted-foreground">kcal</span>
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="outline">{meal.basis === "label" ? "From label" : "AI estimate"}</Badge>
        {meal.edited ? <Badge variant="outline">Edited</Badge> : null}
        <span className="text-xs text-muted-foreground">
          P {meal.protein_g} g · C {meal.carbs_g} g · F {meal.fat_g} g
        </span>
        <div className="ml-auto flex gap-1">
          <Button variant="ghost" size="sm" className="min-h-11 lg:min-h-8" onClick={() => onEdit(meal)} disabled={busy} aria-label={`Edit ${meal.name}`}>
            <Pencil aria-hidden /> Edit
          </Button>
          <Button
            variant={confirm.armed ? "destructive" : "ghost"}
            size="sm"
            className="min-h-11 lg:min-h-8"
            onClick={confirm.tap}
            disabled={busy}
            aria-label={confirm.armed ? `Tap again to delete ${meal.name}` : `Delete ${meal.name}`}
          >
            <Trash2 aria-hidden /> {confirm.armed ? "Tap again" : "Delete"}
          </Button>
        </div>
      </div>
    </li>
  );
}
