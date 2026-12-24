// src/features/learning/projects/components/SavedProjectCard.tsx
/**
 * One saved project. View mode shows the project and its comments. Edit mode
 * changes the fields by hand (list fields are one item per line). Comments
 * can be added and removed. Delete needs a second tap that names the project.
 */
"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Check, Clock, MessageSquare, Pencil, Trash2, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { Textarea } from "@/components/ui/textarea";
import {
  addSavedProjectCommentAction,
  deleteSavedProjectAction,
  deleteSavedProjectCommentAction,
  updateSavedProjectAction,
  type SavedResult,
} from "../actions/saved";
import {
  PROJECT_STATUSES,
  PROJECT_STATUS_LABELS,
  type ProjectStatus,
  type SavedProject,
  type SavedProjectPatch,
} from "../types";

const CONFIRM_WINDOW_MS = 4000;

/** Runs a saved-list action and replaces the page's list with its result. */
export type Run = (action: () => Promise<SavedResult>, onDone?: () => void) => void;

interface EditDraft {
  title: string;
  description: string;
  estimated_hours: string;
  key_concepts: string;
  prerequisites: string;
  deliverables: string;
  stretch_goals: string;
}

function toLines(items: string[]): string {
  return items.join("\n");
}

function fromLines(text: string): string[] {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

function draftFrom(project: SavedProject): EditDraft {
  return {
    title: project.title,
    description: project.description,
    estimated_hours: project.estimated_hours ? String(project.estimated_hours) : "",
    key_concepts: toLines(project.key_concepts),
    prerequisites: toLines(project.prerequisites),
    deliverables: toLines(project.deliverables),
    stretch_goals: toLines(project.stretch_goals),
  };
}

/** Turns the edit form into a patch. Returns an error message when a value is invalid. */
function patchFrom(draft: EditDraft): SavedProjectPatch | string {
  const hoursText = draft.estimated_hours.trim();
  let hours: number | null = null;
  if (hoursText) {
    const parsed = Number(hoursText);
    if (!Number.isInteger(parsed) || parsed < 1) return "Estimated hours must be a whole number of 1 or more.";
    hours = parsed;
  }
  return {
    title: draft.title.trim(),
    description: draft.description.trim(),
    estimated_hours: hours,
    key_concepts: fromLines(draft.key_concepts),
    prerequisites: fromLines(draft.prerequisites),
    deliverables: fromLines(draft.deliverables),
    stretch_goals: fromLines(draft.stretch_goals),
  };
}

/**
 * Two taps: the first asks, the second confirms. While it waits for the second
 * tap, `hint` is shown on screen so a sighted user sees what will be deleted.
 */
function TwoTapDelete({
  label,
  hint,
  onConfirm,
  disabled,
  className,
  compact = false,
}: {
  label: string;
  hint?: string;
  onConfirm: () => void;
  disabled?: boolean;
  className?: string;
  /** Phones: show only the icon until the first tap. */
  compact?: boolean;
}) {
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    if (!confirming) return;
    const timer = setTimeout(() => setConfirming(false), CONFIRM_WINDOW_MS);
    return () => clearTimeout(timer);
  }, [confirming]);

  return (
    <>
      <Button
        type="button"
        variant={confirming ? "destructive" : "ghost"}
        className={className}
        disabled={disabled}
        aria-label={confirming ? `Confirm delete: ${label}` : `Delete ${label}`}
        onClick={() => {
          if (confirming) {
            setConfirming(false);
            onConfirm();
          } else {
            setConfirming(true);
          }
        }}
      >
        <Trash2 className="h-4 w-4" aria-hidden />
        <span className={compact && !confirming ? "max-md:sr-only" : undefined}>
          {confirming ? "Tap again to delete" : "Delete"}
        </span>
      </Button>
      {confirming && hint && (
        <p role="status" className="basis-full text-sm font-medium text-destructive">
          {hint}
        </p>
      )}
    </>
  );
}

function ListBlock({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <details className="group rounded-md border border-border/70 px-3 py-2">
      <summary className="flex min-h-11 cursor-pointer items-center text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring">
        {title} ({items.length})
      </summary>
      <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
        {items.map((item, i) => (
          <li key={`${item}-${i}`}>{item}</li>
        ))}
      </ul>
    </details>
  );
}

export function SavedProjectCard({
  project,
  index,
  run,
  busy,
  onDeleted,
}: {
  project: SavedProject;
  index: number;
  run: Run;
  busy: boolean;
  /** Called after the project is deleted, so the page can offer undo. */
  onDeleted?: (project: SavedProject) => void;
}) {
  const [draft, setDraft] = useState<EditDraft | null>(null);
  const [editError, setEditError] = useState<string | null>(null);
  const [commentText, setCommentText] = useState("");

  function startEdit() {
    setEditError(null);
    setDraft(draftFrom(project));
  }

  function saveEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft) return;
    const patch = patchFrom(draft);
    if (typeof patch === "string") {
      setEditError(patch);
      return;
    }
    run(() => updateSavedProjectAction(project.id, patch), () => setDraft(null));
  }

  function addComment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = commentText.trim();
    if (!text) return;
    run(() => addSavedProjectCommentAction(project.id, text), () => setCommentText(""));
  }

  const headingId = `saved-project-${project.id}`;

  return (
    <Card aria-labelledby={headingId} className="max-md:overflow-visible">
      <CardHeader className="gap-2">
        <CardTitle id={headingId} className="flex flex-wrap items-start gap-2 text-base">
          <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
            {index + 1}
          </span>
          <span className="min-w-0 flex-1 break-words">{project.title}</span>
          {project.estimated_hours ? (
            <Badge variant="secondary" className="gap-1">
              <Clock className="h-3 w-3" />
              {project.estimated_hours}h
            </Badge>
          ) : null}
        </CardTitle>
        {!draft && (
          <div className="flex flex-wrap gap-2 max-md:*:flex-1">
            <Button
              type="button"
              variant="outline"
              className="h-11 sm:h-11 gap-2 md:h-8"
              onClick={startEdit}
              disabled={busy}
              aria-label={`Edit ${project.title}`}
            >
              <Pencil className="h-4 w-4" aria-hidden />
              Edit
            </Button>
            <TwoTapDelete
              label={project.title}
              hint={`Tap again to delete "${project.title}". You can undo it for a few seconds after.`}
              className="h-11 sm:h-11 gap-2 md:h-8"
              disabled={busy}
              onConfirm={() => run(() => deleteSavedProjectAction(project.id), () => onDeleted?.(project))}
            />
          </div>
        )}
        {!draft && (
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <label htmlFor={`${project.id}-status`} className="font-medium">
              Status
            </label>
            <select
              id={`${project.id}-status`}
              value={project.status}
              disabled={busy}
              onChange={(e) =>
                run(() => updateSavedProjectAction(project.id, { status: e.target.value as ProjectStatus }))
              }
              className="h-11 sm:h-11 rounded-md border bg-background px-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 md:h-8 md:text-sm"
            >
              {PROJECT_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {PROJECT_STATUS_LABELS[status]}
                </option>
              ))}
            </select>
            {project.status === "done" && project.completedAt && (
              <span className="text-xs text-muted-foreground">
                Done {new Date(project.completedAt).toLocaleDateString()}
              </span>
            )}
          </div>
        )}
      </CardHeader>

      <CardContent className="space-y-4">
        {draft ? (
          <form onSubmit={saveEdit} className="space-y-3" aria-label={`Edit ${project.title}`}>
            <div className="space-y-1.5">
              <Label htmlFor={`${project.id}-title`}>Title</Label>
              <Input
                id={`${project.id}-title`}
                value={draft.title}
                maxLength={200}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`${project.id}-description`}>Description</Label>
              <Textarea
                id={`${project.id}-description`}
                value={draft.description}
                maxLength={2000}
                rows={3}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`${project.id}-hours`}>Estimated hours</Label>
              <Input
                id={`${project.id}-hours`}
                inputMode="numeric"
                placeholder="e.g. 12 (leave empty for none)"
                value={draft.estimated_hours}
                onChange={(e) => setDraft({ ...draft, estimated_hours: e.target.value })}
              />
            </div>
            {(
              [
                ["key_concepts", "Key concepts"],
                ["prerequisites", "Prerequisites"],
                ["deliverables", "Deliverables"],
                ["stretch_goals", "Stretch goals"],
              ] as const
            ).map(([field, label]) => (
              <div key={field} className="space-y-1.5">
                <Label htmlFor={`${project.id}-${field}`}>{label}</Label>
                <Textarea
                  id={`${project.id}-${field}`}
                  value={draft[field]}
                  rows={3}
                  placeholder="One item per line"
                  onChange={(e) => setDraft({ ...draft, [field]: e.target.value })}
                />
              </div>
            ))}
            {editError && (
              <p role="alert" className="text-sm text-destructive">
                {editError}
              </p>
            )}
            <div className="flex flex-wrap gap-2 max-md:sticky max-md:bottom-0 max-md:z-10 max-md:bg-card max-md:py-2 max-md:pb-[max(0.5rem,env(safe-area-inset-bottom))] max-md:*:flex-1">
              <Button type="submit" className="h-11 sm:h-11 gap-2 md:h-9" disabled={busy}>
                <Check className="h-4 w-4" aria-hidden />
                Save changes
              </Button>
              <Button
                type="button"
                variant="outline"
                className="h-11 sm:h-11 gap-2 md:h-9"
                onClick={() => {
                  setEditError(null);
                  setDraft(null);
                }}
                disabled={busy}
              >
                <X className="h-4 w-4" aria-hidden />
                Cancel
              </Button>
            </div>
          </form>
        ) : (
          <>
            {project.description.trim() && (
              <MarkdownContent content={project.description.trim()} listen={false} className="text-sm text-muted-foreground" />
            )}
            <div className="space-y-2">
              <ListBlock title="Key concepts" items={project.key_concepts} />
              <ListBlock title="Prerequisites" items={project.prerequisites} />
              <ListBlock title="Deliverables" items={project.deliverables} />
              <ListBlock title="Stretch goals" items={project.stretch_goals} />
            </div>
          </>
        )}

        <section aria-label={`Comments on ${project.title}`} className="space-y-2 border-t border-border/60 pt-3">
          <h3 className="flex items-center gap-2 text-sm font-medium">
            <MessageSquare className="h-4 w-4 text-primary" aria-hidden />
            Comments ({project.comments.length})
          </h3>
          {project.comments.length > 0 && (
            <ul className="space-y-2">
              {project.comments.map((comment) => (
                <li
                  key={comment.id}
                  className="flex items-start gap-2 rounded-md bg-muted/50 px-3 py-2 text-sm"
                >
                  <p className="min-w-0 flex-1 whitespace-pre-wrap break-words">{comment.text}</p>
                  <TwoTapDelete
                    label={`this comment on ${project.title}`}
                    className="size-11 shrink-0 p-0 max-md:w-auto max-md:min-w-11 max-md:px-2 md:size-8"
                    compact
                    disabled={busy}
                    onConfirm={() =>
                      run(() => deleteSavedProjectCommentAction(project.id, comment.id))
                    }
                  />
                </li>
              ))}
            </ul>
          )}
          <form onSubmit={addComment} className="space-y-2">
            <Label htmlFor={`${project.id}-comment`} className="sr-only">
              Add a comment
            </Label>
            <Textarea
              id={`${project.id}-comment`}
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              maxLength={2000}
              rows={2}
              placeholder="Add a note about this project"
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                  e.preventDefault();
                  e.currentTarget.form?.requestSubmit();
                }
              }}
            />
            <Button
              type="submit"
              variant="outline"
              className="h-11 sm:h-11 max-md:w-full md:h-8"
              disabled={busy || !commentText.trim()}
            >
              Add comment
            </Button>
          </form>
        </section>
      </CardContent>
    </Card>
  );
}
