// src/features/learning/skill-architect/components/SkillProgressPanel.tsx
/**
 * Progress tracking for a saved tree: an overall progress bar, a checkbox per
 * root skill grouped by level, and a form that sends a progress note to the
 * model for an updated tree and next steps.
 */
"use client";

import { useState, useTransition } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { VoiceTextarea } from "@/features/voice";
import { Button } from "@/components/ui/button";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { ResultCallout } from "@/features/learning/explainer/components/ResultCallout";
import { ListChecks, Sparkles } from "lucide-react";
import {
  PROGRESS_NOTE_MAX,
  PROGRESS_NOTE_MIN,
  type SkillArchitectTree,
} from "../types";
import { levelProgress, treeProgress } from "../lib/progress";
import { setCompletedSkillsAction, updateSkillProgressAction } from "../actions/progress";

interface SkillProgressPanelProps {
  tree: SkillArchitectTree;
  onChange: (tree: SkillArchitectTree) => void;
}

export function SkillProgressPanel({ tree, onChange }: SkillProgressPanelProps) {
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSaving, startSave] = useTransition();
  const [isUpdating, startUpdate] = useTransition();

  const levels = tree.response.skill_tree_levels;
  const completed = tree.completed_skills;
  const overall = treeProgress(tree);
  const percent = overall.total === 0 ? 0 : Math.round((overall.done / overall.total) * 100);
  const busy = isSaving || isUpdating;

  const toggle = (skill: string, checked: boolean) => {
    const next = checked
      ? [...completed, skill]
      : completed.filter((item) => item !== skill);
    setError(null);
    startSave(async () => {
      try {
        onChange(await setCompletedSkillsAction(tree.id, next));
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not save progress.");
      }
    });
  };

  const submitUpdate = () => {
    const trimmed = note.trim();
    if (trimmed.length < PROGRESS_NOTE_MIN) {
      setError(`Describe your progress in at least ${PROGRESS_NOTE_MIN} characters.`);
      return;
    }
    setError(null);
    startUpdate(async () => {
      try {
        onChange(await updateSkillProgressAction(tree.id, trimmed));
        setNote("");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not update the tree. Try again.");
      }
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <ListChecks className="h-4 w-4 text-primary" />
          Your progress
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">
              {overall.done} of {overall.total} root skills done
            </span>
            <span className="font-medium">{percent}%</span>
          </div>
          <Progress value={percent} aria-label="Overall progress" />
        </div>

        {levels.map((level, levelIndex) => {
          const progress = levelProgress(level, completed);
          return (
            <section key={`${level.level_name}-${levelIndex}`} className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold">{level.level_name}</h3>
                <span className="text-xs text-muted-foreground">
                  {progress.done}/{progress.total}
                </span>
              </div>
              <ul className="space-y-2">
                {level.root_skills.map((skill) => {
                  const id = `skill-${levelIndex}-${skill}`;
                  return (
                    <li key={skill} className="flex items-start gap-3">
                      <Checkbox
                        id={id}
                        className="mt-0.5"
                        checked={completed.includes(skill)}
                        disabled={busy}
                        onCheckedChange={(checked) => toggle(skill, checked === true)}
                      />
                      <label htmlFor={id} className="text-sm leading-snug">
                        {skill}
                      </label>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}

        <div className="space-y-2 border-t pt-4">
          <label htmlFor="progress-note" className="text-sm font-medium">
            What have you done since last time?
          </label>
          <VoiceTextarea
            id="progress-note"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            maxLength={PROGRESS_NOTE_MAX}
            disabled={busy}
            placeholder="e.g. Finished caching basics and built a small cache. Stuck on consistent hashing."
            className="min-h-20"
          />
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-muted-foreground">
              {note.length}/{PROGRESS_NOTE_MAX}
            </span>
            <Button type="button" onClick={submitUpdate} disabled={busy || note.trim().length === 0} className="gap-2">
              <Sparkles className="h-4 w-4" />
              {isUpdating ? "Working out next steps…" : "Get next steps"}
            </Button>
          </div>
        </div>

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}

        {tree.last_update && (
          <div className="space-y-3">
            <ResultCallout icon={ListChecks} title="Latest progress read" tone="info">
              <MarkdownContent content={tree.last_update.summary} />
            </ResultCallout>
            {tree.last_update.next_steps.trim() !== "" && (
              <ResultCallout icon={Sparkles} title="Next steps" tone="success">
                <MarkdownContent content={tree.last_update.next_steps} />
              </ResultCallout>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
