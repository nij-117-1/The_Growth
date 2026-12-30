// src/features/learning/skill-architect/components/SkillProgressPanel.tsx
/**
 * Progress tracking for a saved tree. Order, top to bottom: overall progress, the next skill with a
 * one-tap "Mark done", the progress note (what the model is sent, and its reply right under it), and
 * then the root skills grouped by level for editing. The root skills are listed only here.
 *
 * While a save is running the checkboxes and edit buttons are disabled on purpose
 * (one write at a time, so a late reply cannot overwrite a newer one). A text status
 * says so.
 */
"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { VoiceTextarea } from "@/features/voice";
import { Button } from "@/components/ui/button";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { ResultCallout } from "@/features/learning/explainer/components/ResultCallout";
import { Check, ChevronDown, ListChecks, Pencil, Sparkles, Target, Trash2 } from "lucide-react";
import {
  PROGRESS_NOTE_MAX,
  PROGRESS_NOTE_MIN,
  SKILL_NAME_MAX,
  type SkillArchitectTree,
} from "../types";
import { currentLevelIndex, levelProgress, nextRootSkill, reconcileCompleted, treeProgress } from "../lib/progress";
import { setCompletedSkillsAction, updateSkillProgressAction } from "../actions/progress";
import { addSkillAction, removeSkillAction, renameSkillAction } from "../actions/edit";

interface SkillProgressPanelProps {
  tree: SkillArchitectTree;
  onChange: (tree: SkillArchitectTree) => void;
}

export function SkillProgressPanel({ tree, onChange }: SkillProgressPanelProps) {
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [updateError, setUpdateError] = useState<string | null>(null);
  // Which level starts expanded. Fixed at mount so ticking the last box does not close the list in use.
  const [openAtStart] = useState(() =>
    Math.max(0, currentLevelIndex(tree.response.skill_tree_levels, tree.completed_skills)),
  );
  const [isSaving, startSave] = useTransition();
  const [isUpdating, startUpdate] = useTransition();
  const [editing, setEditing] = useState<{ skillId: string; value: string } | null>(null);
  const [adding, setAdding] = useState<Record<number, string>>({});

  const levels = tree.response.skill_tree_levels;
  const completed = tree.completed_skills;
  const overall = treeProgress(tree);
  const percent = overall.total === 0 ? 0 : Math.round((overall.done / overall.total) * 100);
  const busy = isSaving || isUpdating;
  const current = currentLevelIndex(levels, completed);
  const currentLevel = levels[current];
  const next = nextRootSkill(levels, completed);

  /**
   * Runs one save. `optimistic` is shown straight away and rolled back if the server
   * rejects the change. `onDone` runs only after success.
   */
  const save = (
    optimistic: SkillArchitectTree | null,
    run: () => Promise<SkillArchitectTree>,
    onDone?: () => void,
  ) => {
    const previous = tree;
    setError(null);
    if (optimistic) onChange(optimistic);
    startSave(async () => {
      try {
        onChange(await run());
        onDone?.();
      } catch (err) {
        if (optimistic) onChange(previous);
        setError(err instanceof Error ? err.message : "Could not save your changes.");
      }
    });
  };

  const toggle = (skillId: string, checked: boolean) => {
    const nextIds = checked
      ? [...completed, skillId]
      : completed.filter((item) => item !== skillId);
    save(
      { ...tree, completed_skills: reconcileCompleted(nextIds, levels) },
      () => setCompletedSkillsAction(tree.id, nextIds),
    );
  };

  const commitRename = (skillId: string) => {
    if (!editing) return;
    const value = editing.value;
    save(null, () => renameSkillAction(tree.id, skillId, value), () => setEditing(null));
  };

  const removeSkill = (skillId: string, name: string, done: boolean) => {
    let allowCompleted = false;
    if (done) {
      if (!window.confirm(`"${name}" is marked done. Removing it also removes its done mark. Remove it?`)) return;
      allowCompleted = true;
    } else if (!window.confirm(`Remove "${name}" from this tree?`)) {
      return;
    }
    save(null, () => removeSkillAction(tree.id, skillId, allowCompleted));
  };

  const addSkill = (levelIndex: number) => {
    const value = (adding[levelIndex] ?? "").trim();
    if (!value) return;
    save(
      null,
      () => addSkillAction(tree.id, levelIndex, value),
      () => setAdding((current) => ({ ...current, [levelIndex]: "" })),
    );
  };

  const submitUpdate = () => {
    const trimmed = note.trim();
    if (trimmed.length < PROGRESS_NOTE_MIN) {
      setUpdateError(`Describe your progress in at least ${PROGRESS_NOTE_MIN} characters.`);
      return;
    }
    setUpdateError(null);
    startUpdate(async () => {
      try {
        onChange(await updateSkillProgressAction(tree.id, trimmed));
        setNote("");
        toast.success("Next steps updated.");
      } catch (err) {
        setUpdateError(err instanceof Error ? err.message : "Could not update the tree. Try again.");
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

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}

        {next && currentLevel ? (
          <div className="space-y-3 rounded-lg border border-primary/30 bg-primary/10 p-4">
            <div className="space-y-1">
              <p className="flex items-center gap-2 text-sm font-semibold">
                <Target className="h-4 w-4 shrink-0" aria-hidden />
                Next up: {next.name}
              </p>
              <p className="text-xs text-muted-foreground">
                {currentLevel.level_name} · {next.left} skill{next.left === 1 ? "" : "s"} left
              </p>
            </div>
            <Button
              type="button"
              className="w-full gap-2 sm:w-auto"
              disabled={busy}
              onClick={() => toggle(next.skillId, true)}
            >
              <Check className="h-4 w-4" aria-hidden />
              Mark &ldquo;{next.name}&rdquo; done
            </Button>
            {currentLevel.proof_of_mastery.trim() !== "" && (
              <div className="text-sm">
                <p className="font-medium">Prove this level by:</p>
                <MarkdownContent content={currentLevel.proof_of_mastery.trim()} />
              </div>
            )}
          </div>
        ) : (
          overall.total > 0 && (
            <p role="status" className="rounded-lg border border-success/30 bg-success/10 p-4 text-sm font-medium">
              Every root skill is done. Regenerate the tree with a higher target to keep going.
            </p>
          )
        )}

        {isSaving && (
          <p role="status" className="text-sm text-muted-foreground">
            Saving your changes. Checkboxes and edit buttons are paused until this finishes.
          </p>
        )}

        <div className="space-y-2 rounded-lg border border-border p-4">
          <label htmlFor="progress-note" className="text-sm font-medium">
            What have you done since last time?
          </label>
          <p id="progress-note-privacy" className="text-xs text-muted-foreground">
            Your note and the current tree are sent to an AI model. It may reword or add skills; skills you finished are kept.
          </p>
          <VoiceTextarea
            id="progress-note"
            aria-describedby="progress-note-privacy"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            maxLength={PROGRESS_NOTE_MAX}
            disabled={busy}
            placeholder="e.g. Finished caching basics and built a small cache. Stuck on consistent hashing."
            className="min-h-20"
          />
          <div className="flex items-center justify-between gap-2 max-md:flex-col max-md:items-stretch">
            <span className="text-xs text-muted-foreground">
              {note.length}/{PROGRESS_NOTE_MAX}
            </span>
            <Button
              type="button"
              onClick={submitUpdate}
              disabled={busy || note.trim().length < PROGRESS_NOTE_MIN}
              className="gap-2"
            >
              <Sparkles className="h-4 w-4" />
              {isUpdating ? "Working out next steps…" : "Get next steps"}
            </Button>
          </div>
          {note.trim().length > 0 && note.trim().length < PROGRESS_NOTE_MIN && (
            <p className="text-xs text-muted-foreground">
              Describe your progress in at least {PROGRESS_NOTE_MIN} characters.
            </p>
          )}
          {isUpdating && (
            <p role="status" className="text-sm text-muted-foreground">
              Working out your next steps. This can take a moment. Your note stays here while it runs.
            </p>
          )}
          {updateError && (
            <p role="alert" className="text-sm text-destructive">
              {updateError}
            </p>
          )}
          {tree.last_update && (
            <div className="space-y-3 pt-2" aria-live="polite">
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
        </div>

        <div className="space-y-3">
          <p className="text-sm font-semibold">Root skills by level</p>
          {levels.map((level, levelIndex) => {
          const progress = levelProgress(level, completed);
          const ids = level.root_skill_ids ?? [];
          const draft = adding[levelIndex] ?? "";
          return (
            <details
              key={`${level.level_name}-${levelIndex}`}
              open={levelIndex === openAtStart}
              className="group space-y-2 rounded-lg border border-border px-3 max-md:px-2"
            >
              <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-md py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
                <ChevronDown className="h-4 w-4 shrink-0 -rotate-90 group-open:rotate-0" aria-hidden />
                <h3 className="min-w-0 flex-1 text-sm font-semibold">{level.level_name}</h3>
                <span className="text-xs text-muted-foreground">
                  {progress.done}/{progress.total}
                </span>
              </summary>
              <ul className="space-y-2">
                {level.root_skills.map((skill, position) => {
                  const skillId = ids[position];
                  if (!skillId) return null;
                  const done = completed.includes(skillId);
                  const checkId = `skill-${skillId}`;

                  if (editing?.skillId === skillId) {
                    return (
                      <li key={skillId} className="flex flex-wrap items-center gap-2">
                        <Input
                          aria-label={`New name for ${skill}`}
                          value={editing.value}
                          maxLength={SKILL_NAME_MAX}
                          disabled={busy}
                          className="h-11 sm:h-11 max-w-xs text-base md:h-8 sm:text-sm max-md:h-11 max-md:max-w-none max-md:basis-full max-md:text-base"
                          onChange={(event) => setEditing({ skillId, value: event.target.value })}
                          onKeyDown={(event) => {
                            if (event.key === "Enter") {
                              event.preventDefault();
                              commitRename(skillId);
                            } else if (event.key === "Escape") {
                              setEditing(null);
                            }
                          }}
                        />
                        <Button
                          type="button"
                          size="sm"
                          className="h-11 sm:h-11 md:h-8 max-md:h-11"
                          disabled={busy || editing.value.trim() === ""}
                          onClick={() => commitRename(skillId)}
                        >
                          Save name
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          className="h-11 sm:h-11 md:h-8 max-md:h-11"
                          disabled={busy}
                          onClick={() => setEditing(null)}
                        >
                          Cancel
                        </Button>
                      </li>
                    );
                  }

                  return (
                    <li key={skillId} className="flex items-start gap-3 max-md:gap-1">
                      <Checkbox
                        id={checkId}
                        className="mt-0.5 max-md:mt-3.5 max-md:mr-2"
                        checked={done}
                        disabled={busy}
                        onCheckedChange={(checked) => toggle(skillId, checked === true)}
                      />
                      <label htmlFor={checkId} className="min-w-0 flex-1 break-words py-2.5 text-sm leading-snug sm:py-0 max-md:min-h-11 max-md:py-3">
                        {skill}
                      </label>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-11 shrink-0 md:size-8"
                        aria-label={`Rename ${skill}`}
                        disabled={busy}
                        onClick={() => setEditing({ skillId, value: skill })}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-11 shrink-0 md:size-8"
                        aria-label={`Remove ${skill}`}
                        disabled={busy}
                        onClick={() => removeSkill(skillId, skill, done)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </li>
                  );
                })}
              </ul>
              <form
                className="flex flex-wrap items-center gap-2 pb-3 pt-1"
                onSubmit={(event) => {
                  event.preventDefault();
                  addSkill(levelIndex);
                }}
              >
                <Input
                  aria-label={`Add a root skill to ${level.level_name}`}
                  placeholder="Add a root skill"
                  value={draft}
                  maxLength={SKILL_NAME_MAX}
                  disabled={busy}
                  className="h-11 sm:h-11 max-w-xs text-base md:h-8 sm:text-sm max-md:h-11 max-md:max-w-none max-md:flex-1 max-md:basis-32 max-md:text-base"
                  onChange={(event) =>
                    setAdding((current) => ({ ...current, [levelIndex]: event.target.value }))
                  }
                />
                <Button
                  type="submit"
                  size="sm"
                  variant="outline"
                  className="h-11 sm:h-11 md:h-8 max-md:h-11"
                  disabled={busy || draft.trim() === ""}
                >
                  Add skill
                </Button>
              </form>
            </details>
          );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
