"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { TwoTapDelete } from "@/features/practical/shared/TwoTapDelete";
import { deleteDishAction } from "../../cookbook/actions";
import { RESULTS, type Dish } from "../../cookbook/dish";
import { CookMode } from "./CookMode";
import { MadeIt } from "./MadeIt";

export function Cookbook({ initial }: { initial: Dish[] }) {
  const [dishes, setDishes] = useState(initial);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  const remove = (id: string) =>
    start(async () => {
      setError("");
      try {
        const result = await deleteDishAction(id);
        if (result.ok) setDishes((list) => list.filter((dish) => dish.id !== id));
        else setError(result.error);
      } catch {
        setError("Could not delete. Try again.");
      }
    });

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold">My cookbook</h1>
        <p className="text-sm text-muted-foreground">Dishes you made, newest first.</p>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" className="h-11"><Link href="/tools/recipe-finder">Find a recipe</Link></Button>
          <Button asChild variant="outline" className="h-11"><Link href="/gym/x/studio-making-cooking">Cooking practice with feedback</Link></Button>
          <Button asChild variant="outline" className="h-11"><Link href="/skills/cooking">First 12 dishes</Link></Button>
        </div>
      </header>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {dishes.length === 0 && <p className="text-sm text-muted-foreground">Nothing yet. Find a recipe, cook it, then tap “I made it”.</p>}
      <ul className="grid gap-4 md:grid-cols-2">
        {dishes.map((dish) => (
          <li key={dish.id} className="min-w-0 space-y-2 rounded-xl border border-border bg-card p-4 text-sm">
            {/* A stored data URL: next/image has nothing to optimise. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {dish.photo && <img src={dish.photo} alt={`Your photo of ${dish.name}`} className="max-h-64 w-full rounded-lg object-cover" />}
            <h2 className="break-words text-base font-semibold">{dish.name}</h2>
            <p className="text-muted-foreground">{dish.day} · {RESULTS[dish.result]}{dish.total_time && ` · ${dish.total_time}`}</p>
            {dish.note && <p className="whitespace-pre-wrap break-words">{dish.note}</p>}
            {dish.steps.length > 0 && (
              <details>
                <summary className="min-h-11 cursor-pointer py-2">Steps</summary>
                <ol className="list-decimal space-y-1 pl-5">{dish.steps.map((step, index) => <li key={index}>{step}</li>)}</ol>
              </details>
            )}
            <div className="flex flex-wrap gap-2">
              <CookMode name={dish.name} steps={dish.steps} />
              <MadeIt name={dish.name} total_time={dish.total_time} steps={dish.steps} />
              <TwoTapDelete name={dish.name} disabled={pending} onDelete={() => remove(dish.id)} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
