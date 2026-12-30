// src/features/tools/counters/components/CounterCard.tsx
"use client";

import { Flame, Minus, Plus, RotateCcw, Trash2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { progressOf } from "../lib/counters";
import { displayCount, PERIOD_LABELS, PERIOD_NOW, PERIOD_UNITS, streakOf, type RepeatingPeriod } from "../lib/periods";
import type { Counter } from "../types";
import { CounterEditDialog } from "./CounterEditDialog";

interface CounterCardProps {
  counter: Counter;
  now: Date;
  onChange: (delta: number) => void;
  onReset: () => void;
  onEdit: (name: string, target: number) => void;
  onDelete: () => void;
}

/**
 * One counter: the count against its target, with buttons to change it. A period counter
 * shows its streak. It can be edited, and delete asks first.
 */
export function CounterCard({ counter, now, onChange, onReset, onEdit, onDelete }: CounterCardProps) {
  const count = displayCount(counter, now);
  const progress = progressOf(count, counter.target);
  const reached = count >= counter.target;
  const periodic = counter.period !== "none";
  const unit = periodic ? PERIOD_UNITS[counter.period as RepeatingPeriod] : null;
  const streak = streakOf(counter, now);
  const nowText = periodic ? PERIOD_NOW[counter.period as RepeatingPeriod] : null;

  return (
    <Card>
      <CardHeader className="flex items-center gap-1">
        <div className="min-w-0 flex-1">
          <CardTitle className="break-words">{counter.name}</CardTitle>
          {periodic && unit ? (
            <p className="text-xs text-muted-foreground">
              {PERIOD_LABELS[counter.period]} target · resets each {unit.one}
            </p>
          ) : null}
        </div>
        <CounterEditDialog counter={counter} onSave={onEdit} />
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button type="button" variant="ghost" size="icon" className="size-11 md:size-8" aria-label={`Delete ${counter.name}`}>
              <Trash2 className="text-destructive" />
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete {counter.name}?</AlertDialogTitle>
              <AlertDialogDescription>Its count will be removed.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={onDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </CardHeader>

      <CardContent className="space-y-3">
        <div className="flex items-baseline gap-2">
          <span className="text-5xl font-bold tabular-nums tracking-tight">{count}</span>
          <span className="text-sm text-muted-foreground">of {counter.target}{nowText ? ` ${nowText}` : ""}</span>
        </div>

        <div
          role="progressbar"
          aria-label={`${counter.name} progress`}
          aria-valuemin={0}
          aria-valuemax={counter.target}
          aria-valuenow={Math.min(count, counter.target)}
          className="h-2 overflow-hidden rounded-full bg-muted"
        >
          <div className="h-full rounded-full bg-primary transition-[width] motion-reduce:transition-none" style={{ width: `${progress * 100}%` }} />
        </div>
        <p aria-live="polite" className={cn("text-sm", reached ? "font-semibold text-primary" : "text-muted-foreground")}>
          {reached ? (nowText ? `Goal reached ${nowText}` : "Goal reached") : `${counter.target - count} to go`}
        </p>

        {periodic && unit ? (
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
            <Flame aria-hidden className={streak.current > 0 ? "size-4 text-primary" : "size-4 text-muted-foreground"} />
            {streak.current > 0 ? (
              <span className="font-semibold">
                {streak.current} {streak.current === 1 ? unit.one : unit.many} in a row
              </span>
            ) : (
              <span className="text-muted-foreground">Reach the target {nowText} to start a streak</span>
            )}
            {streak.best > 0 ? <span className="text-muted-foreground">· best {streak.best}</span> : null}
          </p>
        ) : null}

        <div className="flex items-center justify-between">
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-11 rounded-full"
            aria-label={`Reset ${counter.name}`}
            disabled={count === 0}
            onClick={onReset}
          >
            <RotateCcw />
          </Button>
          <div className="flex gap-3">
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="size-11 rounded-full"
              aria-label={`Subtract 1 from ${counter.name}`}
              disabled={count === 0}
              onClick={() => onChange(-1)}
            >
              <Minus />
            </Button>
            <Button
              type="button"
              size="icon"
              className="size-11 rounded-full"
              aria-label={`Add 1 to ${counter.name}`}
              onClick={() => onChange(1)}
            >
              <Plus />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
