// src/features/tools/food-diary/components/DaySummary.tsx
/** Today's calories against an optional target, plus the macros. Going over is shown plainly, not as an alarm. */
"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { LOW_TARGET_KCAL } from "../lib/records";
import type { DayTotals } from "../types";

interface DaySummaryProps {
  totals: DayTotals;
  target: number | null;
  dayLabel: string;
  mealCount: number;
  busy: boolean;
  onSaveTarget: (value: string, advised: boolean) => void;
}

export function DaySummary({ totals, target, dayLabel, mealCount, busy, onSaveTarget }: DaySummaryProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(target ? String(target) : "");
  const [advised, setAdvised] = useState(false);
  const pct = target ? Math.min(100, Math.round((totals.calories_kcal / target) * 100)) : 0;
  const over = target !== null && totals.calories_kcal > target ? totals.calories_kcal - target : 0;

  function submit(e: FormEvent) {
    e.preventDefault();
    onSaveTarget(draft, advised);
    setEditing(false);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{dayLabel}</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-4">
        <div>
          <p className="text-4xl font-semibold tabular-nums">
            {totals.calories_kcal.toLocaleString("en")}
            <span className="ml-2 text-base font-normal text-muted-foreground">kcal</span>
          </p>
          {target ? (
            <>
              <p className="mt-1 text-sm text-muted-foreground">
                of {target.toLocaleString("en")} kcal target
                {over > 0 ? ` · ${over.toLocaleString("en")} kcal over. Tomorrow is a fresh start.` : ""}
              </p>
              <Progress value={pct} className="mt-3" aria-label={`${pct}% of today's calorie target`} />
            </>
          ) : (
            <p className="mt-1 text-sm text-muted-foreground">
              {mealCount === 0 ? "Nothing logged yet." : "No target set. Add one below if it helps you."}
            </p>
          )}
        </div>

        {target !== null && target < LOW_TARGET_KCAL && (
          <p className="rounded-lg border border-destructive/40 p-3 text-sm">
            Your target is under 1,200 kcal. Please keep it only if a doctor or dietitian is following you.
          </p>
        )}

        <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
          <Macro label="Protein" value={`${totals.protein_g} g`} />
          <Macro label="Carbs" value={`${totals.carbs_g} g`} />
          <Macro label="Fat" value={`${totals.fat_g} g`} />
          <Macro label="Fibre" value={`${totals.fibre_g} g`} />
          <Macro label="Sodium" value={`${totals.sodium_mg} mg`} />
        </dl>

        {editing ? (
          <form onSubmit={submit} className="grid gap-2 rounded-lg border border-border p-3">
            <Label htmlFor="calorie-target">Daily calorie target (optional)</Label>
            <div className="flex gap-2">
              <Input
                id="calorie-target"
                inputMode="numeric"
                placeholder="For example 2000"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                className="max-w-40"
              />
              <Button type="submit" className="min-h-11 lg:min-h-8" disabled={busy}>
                Save
              </Button>
              <Button type="button" variant="ghost" className="min-h-11 lg:min-h-8" onClick={() => setEditing(false)}>
                Cancel
              </Button>
            </div>
            <label className="flex min-h-11 items-center gap-3">
              <input type="checkbox" className="size-5 shrink-0 accent-primary" checked={advised} onChange={(e) => setAdvised(e.target.checked)} />
              A doctor or dietitian has advised this target
            </label>
            {draft !== "" && Number(draft) < LOW_TARGET_KCAL && (
              <p role="alert" className="text-destructive">
                Under 1,200 kcal a day is very low. It can harm your health without medical supervision. If food or weight worries you, talk to a doctor.
              </p>
            )}
            <p className="text-xs text-muted-foreground">Leave it empty to track without a target. Between 500 and 10,000 kcal. Under 18, set a target only on medical advice.</p>
          </form>
        ) : (
          <Button
            variant="outline"
            className="min-h-11 justify-self-start lg:min-h-8"
            onClick={() => {
              setDraft(target ? String(target) : "");
              setEditing(true);
            }}
          >
            {target ? "Change target" : "Set a target (optional)"}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

function Macro({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-muted/50 p-2">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="font-medium tabular-nums">{value}</dd>
    </div>
  );
}
