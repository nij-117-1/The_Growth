// src/features/tools/counters/components/CounterCard.tsx
"use client";

import { Minus, Plus, RotateCcw, Trash2 } from "lucide-react";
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
import type { Counter } from "../types";

interface CounterCardProps {
  counter: Counter;
  onChange: (delta: number) => void;
  onReset: () => void;
  onDelete: () => void;
}

/** One counter: the count against its target, with buttons to change it. Delete asks first. */
export function CounterCard({ counter, onChange, onReset, onDelete }: CounterCardProps) {
  const progress = progressOf(counter.count, counter.target);
  const reached = counter.count >= counter.target;

  return (
    <Card>
      <CardHeader className="flex-row items-center gap-2 space-y-0">
        <CardTitle className="min-w-0 flex-1 truncate">{counter.name}</CardTitle>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button type="button" variant="ghost" size="icon" className="size-11 sm:size-8" aria-label={`Delete ${counter.name}`}>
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
              <AlertDialogAction onClick={onDelete} className="bg-destructive text-white hover:bg-destructive/90">
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </CardHeader>

      <CardContent className="space-y-3">
        <div className="flex items-baseline gap-2">
          <span className="text-5xl font-bold tabular-nums tracking-tight">{counter.count}</span>
          <span className="text-sm text-muted-foreground">of {counter.target}</span>
        </div>

        <div
          role="progressbar"
          aria-label={`${counter.name} progress`}
          aria-valuemin={0}
          aria-valuemax={counter.target}
          aria-valuenow={counter.count}
          className="h-2 overflow-hidden rounded-full bg-muted"
        >
          <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${progress * 100}%` }} />
        </div>
        <p aria-live="polite" className={cn("text-sm", reached ? "font-semibold text-primary" : "text-muted-foreground")}>
          {reached ? "Goal reached" : `${counter.target - counter.count} to go`}
        </p>

        <div className="flex items-center justify-between">
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-11 rounded-full"
            aria-label={`Reset ${counter.name}`}
            disabled={counter.count === 0}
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
              disabled={counter.count === 0}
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
