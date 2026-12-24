"use client";
// src/features/learning/pareto-topics/components/ParetoEditForm.tsx
/**
 * Edits the details a topic list was made from. Saving asks first: keep the topics as they are, or
 * find new ones, which replaces only the topics the learner did not tick.
 */
import { useState, type FormEvent } from "react";
import { Save, X } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { VoiceInput, VoiceTextarea } from "@/features/voice";
import { cn } from "@/lib/utils";
import { PARETO_LEVEL_PRESETS } from "../options";
import { FIELD_MAX, GOAL_MAX, INSTRUCTIONS_MAX, LEVEL_MAX } from "../lib/validate";
import type { ParetoFormValues } from "../types";

interface ParetoEditFormProps {
  initial: ParetoFormValues;
  keptCount: number;
  pending: boolean;
  error: string | null;
  onCancel: () => void;
  onSave: (values: ParetoFormValues, findNew: boolean) => void;
}

export function ParetoEditForm({ initial, keptCount, pending, error, onCancel, onSave }: ParetoEditFormProps) {
  const [values, setValues] = useState<ParetoFormValues>(initial);
  const [confirmOpen, setConfirmOpen] = useState(false);

  function update<K extends keyof ParetoFormValues>(key: K, value: ParetoFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setConfirmOpen(true);
  }

  const replaceText =
    keptCount > 0
      ? `Your ${keptCount} kept ${keptCount === 1 ? "topic stays" : "topics stay"}. Unticked topics are replaced with new ones.`
      : "Nothing is ticked, so every topic is replaced with a new one.";

  return (
    <Card className="gap-4 p-4">
      <form onSubmit={review} className="space-y-4" aria-label="Edit topic list details">
        <div className="space-y-2">
          <Label htmlFor="pt-edit-field">Field or subject</Label>
          <VoiceInput
            id="pt-edit-field"
            className="h-11 sm:h-11 scroll-mb-28 md:h-8"
            placeholder="e.g. Data analysis"
            value={values.field}
            maxLength={FIELD_MAX}
            required
            autoFocus
            disabled={pending}
            onChange={(event) => update("field", event.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="pt-edit-goal">Your goal</Label>
          <VoiceInput
            id="pt-edit-goal"
            className="h-11 sm:h-11 scroll-mb-28 md:h-8"
            placeholder="e.g. Get a first job as an analyst"
            value={values.goal}
            maxLength={GOAL_MAX}
            required
            disabled={pending}
            onChange={(event) => update("goal", event.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="pt-edit-level">Level to achieve</Label>
          <VoiceInput
            id="pt-edit-level"
            className="h-11 sm:h-11 scroll-mb-28 md:h-8"
            list="pt-edit-level-presets"
            placeholder="Choose a preset or type your own"
            value={values.level}
            maxLength={LEVEL_MAX}
            required
            disabled={pending}
            onChange={(event) => update("level", event.target.value)}
          />
          <datalist id="pt-edit-level-presets">
            {PARETO_LEVEL_PRESETS.map((level) => (
              <option key={level} value={level} />
            ))}
          </datalist>
        </div>

        <div className="space-y-2">
          <Label htmlFor="pt-edit-instructions">Instructions (optional)</Label>
          <VoiceTextarea
            id="pt-edit-instructions"
            className="scroll-mb-28"
            placeholder="e.g. Only free tools and courses"
            value={values.instructions}
            maxLength={INSTRUCTIONS_MAX}
            disabled={pending}
            rows={3}
            onChange={(event) => update("instructions", event.target.value)}
          />
        </div>

        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
        <p role="status" className={pending ? "text-sm text-muted-foreground" : "sr-only"}>
          {pending ? "Saving. Finding new topics can take a minute." : ""}
        </p>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" className="h-11 sm:h-11 md:h-8" disabled={pending} onClick={onCancel}>
            <X className="size-4" />
            Cancel
          </Button>
          <Button type="submit" className="h-11 sm:h-11 md:h-8" disabled={pending}>
            <Save className="size-4" />
            Save details
          </Button>
        </div>
      </form>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Find new topics with these details?</AlertDialogTitle>
            <AlertDialogDescription>
              {`${replaceText} "Save only" changes the details and keeps every topic as it is.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="max-md:h-11">Cancel</AlertDialogCancel>
            <AlertDialogAction className={cn(buttonVariants({ variant: "outline" }), "max-md:h-11")} onClick={() => onSave(values, false)}>
              Save only
            </AlertDialogAction>
            <AlertDialogAction className="max-md:h-11" onClick={() => onSave(values, true)}>Find new topics</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
