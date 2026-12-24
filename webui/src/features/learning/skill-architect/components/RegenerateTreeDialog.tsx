// src/features/learning/skill-architect/components/RegenerateTreeDialog.tsx
/**
 * Regenerates a saved tree for the same topic. The learner re-enters the inputs
 * the model needs (the saved tree does not store them), and the dialog says that
 * done marks carry over to matching skills before anything runs.
 */
"use client";

import { useState, useTransition } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RefreshCw } from "lucide-react";
import type { SkillArchitectTree } from "../types";
import { regenerateSkillTreeAction } from "../actions/edit";

interface RegenerateTreeDialogProps {
  tree: SkillArchitectTree;
  onRegenerated: (tree: SkillArchitectTree) => void;
}

export function RegenerateTreeDialog({ tree, onRegenerated }: RegenerateTreeDialogProps) {
  const [open, setOpen] = useState(false);
  const [proficiency, setProficiency] = useState(tree.inputs?.current_proficiency ?? "");
  const [target, setTarget] = useState(tree.inputs?.target_mastery_level ?? "");
  const [constraints, setConstraints] = useState(tree.inputs?.learning_constraints ?? "");
  const [error, setError] = useState<string | null>(null);
  const [isRunning, startRun] = useTransition();

  const submit = () => {
    setError(null);
    startRun(async () => {
      try {
        const updated = await regenerateSkillTreeAction(tree.id, {
          current_proficiency: proficiency,
          target_mastery_level: target,
          learning_constraints: constraints,
        });
        onRegenerated(updated);
        setOpen(false);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not regenerate the skill tree. Try again.");
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !isRunning && setOpen(next)}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="h-11 sm:h-11 gap-2 md:h-7 max-md:h-11">
          <RefreshCw className="h-4 w-4" />
          Regenerate tree
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto max-md:top-auto max-md:bottom-0 max-md:left-0 max-md:max-w-full max-md:translate-x-0 max-md:translate-y-0 max-md:rounded-b-none max-md:pb-[max(1rem,env(safe-area-inset-bottom))]">
        <DialogHeader>
          <DialogTitle>Regenerate this skill tree?</DialogTitle>
          <DialogDescription>
            A new tree is generated for &ldquo;{tree.topic}&rdquo; and replaces the current levels.
            Your done marks carry over to skills that keep the same name, or the same place in the
            same level. Done skills that no longer appear lose their done mark. Edits you made to
            the current tree are not kept. The topic and the fields below are sent to an AI model.
          </DialogDescription>
        </DialogHeader>

        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="regen-proficiency">Current proficiency</Label>
            <Textarea
              id="regen-proficiency"
              required
              minLength={3}
              maxLength={500}
              value={proficiency}
              onChange={(event) => setProficiency(event.target.value)}
              placeholder="Where you are today, e.g. self-taught, intermediate."
              disabled={isRunning}
              className="min-h-16"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="regen-target">Target mastery level</Label>
            <Input
              id="regen-target"
              className="max-md:h-11"
              required
              minLength={3}
              maxLength={200}
              value={target}
              onChange={(event) => setTarget(event.target.value)}
              placeholder="e.g. Competent professional, Expert"
              disabled={isRunning}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="regen-constraints">Learning constraints (optional)</Label>
            <Textarea
              id="regen-constraints"
              maxLength={1000}
              value={constraints}
              onChange={(event) => setConstraints(event.target.value)}
              placeholder="e.g. 5 hours a week"
              disabled={isRunning}
              className="min-h-16"
            />
          </div>

          {isRunning && (
            <p role="status" className="text-sm text-muted-foreground">
              Regenerating the tree. This can take a moment. Your current tree is unchanged until it finishes.
            </p>
          )}
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" className="h-11 sm:h-11 md:h-9 max-md:h-11" disabled={isRunning} onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" className="h-11 sm:h-11 md:h-9 max-md:h-11" disabled={isRunning}>
              {isRunning ? "Regenerating…" : "Regenerate and keep progress"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
