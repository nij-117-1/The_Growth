// src/features/tools/tasks/components/TaskEditor.tsx
/**
 * Edit one task. Save keeps the user here. Leaving any way (Back, a sidebar link, browser Back)
 * saves too, with an Undo, so edits are never lost by accident.
 */
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ArrowLeft, Check, Plus, RotateCcw, Save, Trash2, TriangleAlert, X } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { VoiceInput } from "@/features/voice";
import { Label } from "@/components/ui/label";
import { UNDO_TOAST_MS } from "../lib/completion-toast";
import { dateKey, parseDateKey } from "../lib/dates";
import { newId } from "../lib/ids";
import { requestReminderPermission } from "../lib/notifications";
import { RECURRENCE_OPTIONS } from "../lib/recurrence";
import { formatReminderDate, formatReminderInput, parseReminderInput, presetReminderInput } from "../lib/reminders";
import { dueDateOptions, PRIORITY_LABELS, PRIORITY_OPTIONS } from "../lib/tasks";
import type { Label as TaskLabel, Project, Recurrence, Subtask, Task, TaskPatch, TaskPriority } from "../types";
import { ChoiceChips, ToggleChip } from "./Chips";
import { ConfirmDialog } from "./ConfirmDialog";
import { DateTimeField } from "./DateTimeField";
import { TaskNotes } from "./TaskNotes";

interface Draft {
  title: string;
  notes: string;
  dueDate: string | null;
  priority: TaskPriority;
  projectId: string | null;
  labelIds: string[];
  recurrence: Recurrence;
  reminderText: string;
  subtasks: Subtask[];
}

function draftFrom(task: Task): Draft {
  return {
    title: task.title,
    notes: task.notes,
    dueDate: task.dueDate,
    priority: task.priority,
    projectId: task.projectId,
    labelIds: task.labelIds,
    recurrence: task.recurrence,
    reminderText: formatReminderInput(task.reminderAt),
    subtasks: task.subtasks,
  };
}

/** Only the fields the user changed, so a save never overwrites a newer change made elsewhere. */
function changedFields(baseline: Draft, draft: Draft, reminderAt: string | null): TaskPatch {
  const same = (key: keyof Draft) => JSON.stringify(draft[key]) === JSON.stringify(baseline[key]);
  const patch: TaskPatch = {};
  const title = draft.title.trim();
  if (!same("title") && title) patch.title = title;
  if (!same("notes")) patch.notes = draft.notes.trim();
  if (!same("dueDate")) patch.dueDate = draft.dueDate;
  if (!same("priority")) patch.priority = draft.priority;
  if (!same("projectId")) patch.projectId = draft.projectId;
  if (!same("labelIds")) patch.labelIds = draft.labelIds;
  if (!same("recurrence")) patch.recurrence = draft.recurrence;
  if (!same("reminderText")) patch.reminderAt = reminderAt;
  if (!same("subtasks")) {
    patch.subtasks = draft.subtasks
      .map((subtask) => ({ ...subtask, title: subtask.title.trim() }))
      .filter((subtask) => subtask.title);
  }
  return patch;
}

interface TaskEditorProps {
  task: Task;
  projects: Project[];
  labels: TaskLabel[];
  saveStatus: { state: "saved" | "saving" | "error" };
  onRetrySave: () => void;
  onBack: () => void;
  onSave: (patch: TaskPatch) => void;
  onToggle: () => void;
  onDelete: () => void;
}

export function TaskEditor({ task, projects, labels, saveStatus, onRetrySave, onBack, onSave, onToggle, onDelete }: TaskEditorProps) {
  const [baseline, setBaseline] = useState<Draft>(() => draftFrom(task));
  const [draft, setDraft] = useState<Draft>(baseline);
  const [newSubtask, setNewSubtask] = useState("");
  const [error, setError] = useState<{ field: "title" | "reminder"; message: string } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);

  // A subtask still typed in the box counts as a change, and is saved with the rest.
  const pendingSubtask = newSubtask.trim();
  const dirty = JSON.stringify(draft) !== JSON.stringify(baseline) || pendingSubtask !== "";
  const titleMissing = !draft.title.trim();
  /** Set when the user deletes, so leaving does not save. */
  const dropped = useRef(false);
  const saveOnLeave = useRef<() => void>(() => {});
  const parsedReminder = parseReminderInput(draft.reminderText, new Date(), { allowPast: true });
  const reminderDate = parsedReminder.ok && parsedReminder.iso ? new Date(parsedReminder.iso) : null;
  const dueDateValue = draft.dueDate ? parseDateKey(draft.dueDate) : null;

  function update(patch: Partial<Draft>) {
    setDraft((prev) => ({ ...prev, ...patch }));
  }

  /** Saves the draft. Returns false when validation fails, so the caller can stay on the page. */
  async function save(): Promise<boolean> {
    if (titleMissing) {
      setError({ field: "title", message: "A task needs a title." });
      document.getElementById("task-title")?.focus();
      return false;
    }
    const reminder = parseReminderInput(draft.reminderText, new Date(), {
      allowPast: draft.reminderText === baseline.reminderText,
    });
    if (!reminder.ok) {
      setError({ field: "reminder", message: reminder.error });
      document.getElementById("task-reminder")?.focus();
      return false;
    }
    setError(null);
    setNotice(null);
    if (reminder.iso && !(await requestReminderPermission())) {
      setNotice("Browser notifications are off, so you will only see an in-app reminder while Tasks is open.");
    }
    const next = withPendingSubtask();
    onSave(changedFields(baseline, next, reminder.iso));
    saveOnLeave.current = () => {};
    setDraft(next);
    setBaseline(next);
    setNewSubtask("");
    return true;
  }

  function withPendingSubtask(): Draft {
    // A subtask renamed to nothing is removed.
    const subtasks = draft.subtasks.filter((subtask) => subtask.title.trim());
    if (pendingSubtask) subtasks.push({ id: newId(), title: pendingSubtask, completed: false });
    return { ...draft, subtasks };
  }

  // Leaving another way (sidebar link, browser Back) keeps the edits instead of dropping them.
  useEffect(() => {
    saveOnLeave.current = () => {
      if (dropped.current || !dirty) return;
      const patch = changedFields(baseline, withPendingSubtask(), parsedReminder.ok ? parsedReminder.iso : task.reminderAt);
      if (Object.keys(patch).length === 0) return;
      // What the changed fields held before, for Undo.
      const before = Object.fromEntries(Object.keys(patch).map((key) => [key, task[key as keyof TaskPatch]])) as TaskPatch;
      onSave(patch);
      toast.success("Your task changes were saved", {
        duration: UNDO_TOAST_MS,
        action: { label: "Undo", onClick: () => onSave(before) },
      });
    };
  });
  useEffect(() => () => saveOnLeave.current(), []);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  /** Completing from the editor keeps unsaved edits: they are saved first, and a validation error keeps the user here. */
  async function completeAndLeave() {
    if (dirty && !(await save())) return;
    onToggle();
    onBack();
  }

  // Ctrl+S (or Cmd+S) saves the edits without leaving the page.
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        if (dirty) void save();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  /** Saving happens on the way out. An invalid field keeps the user here, unless the title is simply empty. */
  async function goBack() {
    const reminder = parseReminderInput(draft.reminderText, new Date(), {
      allowPast: draft.reminderText === baseline.reminderText,
    });
    if (dirty && (titleMissing || !reminder.ok)) {
      await save();
      return;
    }
    onBack();
  }

  function addSubtask() {
    const text = newSubtask.trim();
    if (!text) return;
    update({ subtasks: [...draft.subtasks, { id: newId(), title: text, completed: false }] });
    setNewSubtask("");
  }

  function toggleSubtask(id: string) {
    update({
      subtasks: draft.subtasks.map((subtask) =>
        subtask.id === id ? { ...subtask, completed: !subtask.completed } : subtask
      ),
    });
  }

  function renameSubtask(id: string, title: string) {
    update({ subtasks: draft.subtasks.map((subtask) => (subtask.id === id ? { ...subtask, title } : subtask)) });
  }

  function removeSubtask(id: string) {
    update({ subtasks: draft.subtasks.filter((subtask) => subtask.id !== id) });
  }

  function toggleLabel(id: string) {
    update({
      labelIds: draft.labelIds.includes(id)
        ? draft.labelIds.filter((labelId) => labelId !== id)
        : [...draft.labelIds, id],
    });
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4 [&_button]:scroll-mt-32 [&_input]:scroll-mt-32 [&_input]:scroll-mb-28 [&_textarea]:scroll-mt-32 [&_textarea]:scroll-mb-28">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button type="button" variant="ghost" className="h-11 sm:h-8" onClick={() => void goBack()} aria-label="Back to tasks">
          <ArrowLeft />
          Back
        </Button>
        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" className="h-11 sm:h-8" onClick={() => void completeAndLeave()}>
            {task.completed ? <RotateCcw /> : <Check />}
            {task.completed ? "Reopen" : task.recurrence !== "none" ? "Done this round" : "Complete"}
          </Button>
          {saveStatus.state === "error" && !dirty ? (
            <Button type="button" variant="destructive" className="h-11 sm:h-8" onClick={onRetrySave}>
              <TriangleAlert />
              Not saved · Try again
            </Button>
          ) : (
            <Button type="button" className="h-11 sm:h-8" onClick={() => void save()} disabled={!dirty || saveStatus.state === "saving"} aria-live="polite">
              <Save />
              {dirty ? "Save task" : saveStatus.state === "saving" ? "Saving…" : "Saved"}
            </Button>
          )}
        </div>
      </div>

      <p className="hidden text-xs text-muted-foreground md:block">
        Press <kbd className="rounded border px-1">Ctrl</kbd> + <kbd className="rounded border px-1">S</kbd> or Enter in the title to save.
      </p>

      {notice ? (
        <Alert>
          <TriangleAlert />
          <AlertDescription>{notice}</AlertDescription>
        </Alert>
      ) : null}

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
      <div className="space-y-4">
      <Card>
        <CardContent className="space-y-4">
          <div className="grid gap-1.5">
            <Label htmlFor="task-title">Title</Label>
            <VoiceInput
              id="task-title"
              className="h-11 md:h-8"
              value={draft.title}
              maxLength={200}
              aria-invalid={(error?.field === "title" && titleMissing) || undefined}
              aria-describedby={error?.field === "title" && titleMissing ? "task-title-error" : undefined}
              onChange={(event) => update({ title: event.target.value })}
              onKeyDown={(event) => {
                if (event.key === "Enter" && dirty) {
                  event.preventDefault();
                  void save();
                }
              }}
            />
            {error?.field === "title" && titleMissing ? (
              <p id="task-title-error" role="alert" className="text-sm text-destructive">{error.message}</p>
            ) : null}
          </div>
          <TaskNotes value={draft.notes} onChange={(notes) => update({ notes })} />
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-3">
          <h2 className="text-base font-semibold">
            Subtasks
            {draft.subtasks.length > 0 ? (
              <span className="ml-2 text-sm font-normal text-muted-foreground tabular-nums">
                {draft.subtasks.filter((subtask) => subtask.completed).length}/{draft.subtasks.length}
              </span>
            ) : null}
          </h2>
          {draft.subtasks.length === 0 ? <p className="text-xs text-muted-foreground">No subtasks yet.</p> : null}
          {draft.subtasks.map((subtask) => (
            <div key={subtask.id} className="flex items-center gap-2">
              <Checkbox
                className="relative after:absolute after:-inset-3.5 after:content-['']"
                checked={subtask.completed}
                onCheckedChange={() => toggleSubtask(subtask.id)}
                aria-label={`Done: ${subtask.title}`}
              />
              <Input
                value={subtask.title}
                maxLength={200}
                aria-label="Subtask name"
                onChange={(event) => renameSubtask(subtask.id, event.target.value)}
                className={cn("flex-1 border-transparent dark:bg-transparent", subtask.completed && "text-muted-foreground line-through")}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-11 sm:size-8"
                onClick={() => removeSubtask(subtask.id)}
                aria-label={`Remove subtask ${subtask.title}`}
              >
                <X />
              </Button>
            </div>
          ))}
          <div className="grid gap-2">
            <Label htmlFor="task-subtask">New subtask</Label>
            <div className="flex gap-2">
              <VoiceInput wrapperClassName="min-w-0 flex-1"
                id="task-subtask"
                className="h-11 md:h-8"
                placeholder="Name the next step"
                value={newSubtask}
                maxLength={200}
                onChange={(event) => setNewSubtask(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    addSubtask();
                  }
                }}
              />
              <Button type="button" variant="outline" className="h-11 sm:h-8" onClick={addSubtask}>
                <Plus />
                Add
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
      </div>

      <div className="space-y-4">
      <Card>
        <CardContent className="space-y-4">
          <h2 className="text-base font-semibold">Schedule</h2>
          <div className="grid gap-2">
            <span className="text-sm font-semibold">Due date</span>
            <ChoiceChips
              label="Due date"
              options={dueDateOptions(new Date())}
              value={draft.dueDate ?? "none"}
              onChange={(value) => update({ dueDate: value === "none" ? null : value })}
            />
            <DateTimeField
              id="task-due-date"
              label="Pick a date"
              mode="date"
              value={dueDateValue}
              onChange={(date) => update({ dueDate: date ? dateKey(date) : null })}
            />
          </div>

          <div className="grid gap-2">
            <span className="text-sm font-semibold">Repeat</span>
            <ChoiceChips
              label="Repeat"
              options={RECURRENCE_OPTIONS}
              value={draft.recurrence}
              // A repeat needs a start day, so pick today when none is set.
              onChange={(value) =>
                update({ recurrence: value, dueDate: value === "none" ? draft.dueDate : (draft.dueDate ?? dateKey(new Date())) })
              }
            />
            {draft.recurrence !== "none" && !draft.dueDate ? (
              <p className="text-xs text-muted-foreground">Set a due date so the task knows when to repeat.</p>
            ) : null}
          </div>

          <div className="grid gap-2">
            <DateTimeField
              id="task-reminder"
              label="Remind me at"
              mode="datetime"
              value={reminderDate}
              error={error?.field === "reminder" ? error.message : undefined}
              onChange={(date) => {
                setError(null);
                update({ reminderText: date ? formatReminderDate(date) : "" });
              }}
            />
            <div className="flex flex-wrap gap-2">
              <ToggleChip label="In 1 hour" onClick={() => update({ reminderText: presetReminderInput("hour", new Date()) })} />
              <ToggleChip label="Tomorrow 9:00" onClick={() => update({ reminderText: presetReminderInput("tomorrow", new Date()) })} />
              <ToggleChip label="No reminder" onClick={() => update({ reminderText: "" })} />
            </div>
            <p className="text-xs text-muted-foreground">Reminders pop up only while Tasks is open in this browser.</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-4">
          <h2 className="text-base font-semibold">Organise</h2>
          <div className="grid gap-2">
            <span className="text-sm font-semibold">Priority</span>
            <ChoiceChips label="Priority" options={PRIORITY_OPTIONS.map((option) => ({ ...option, label: PRIORITY_LABELS[option.value] }))} value={draft.priority} onChange={(value) => update({ priority: value })} />
          </div>

          <div className="grid gap-2">
            <span className="text-sm font-semibold">Project</span>
            {projects.length > 0 ? (
              <ChoiceChips
                label="Project"
                options={[{ value: "none", label: "No project" }, ...projects.map((p) => ({ value: p.id, label: p.name }))]}
                value={draft.projectId ?? "none"}
                onChange={(value) => update({ projectId: value === "none" ? null : value })}
              />
            ) : (
              <p className="text-xs text-muted-foreground">
                No projects yet. <Link href="/tasks?manage=1" className="underline underline-offset-4">Create one in Manage projects &amp; labels</Link>, or type #Name in the quick-add box.
              </p>
            )}
          </div>

          <div className="grid gap-2">
            <span className="text-sm font-semibold">Labels</span>
            {labels.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {labels.map((label) => (
                  <ToggleChip
                    key={label.id}
                    label={label.name}
                    selected={draft.labelIds.includes(label.id)}
                    onClick={() => toggleLabel(label.id)}
                  />
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">
                No labels yet. <Link href="/tasks?manage=1" className="underline underline-offset-4">Create one in Manage projects &amp; labels</Link>, or type @name in the quick-add box.
              </p>
            )}
          </div>
        </CardContent>
      </Card>
      </div>
      </div>

      {/* Destructive actions sit apart from the routine ones, at the end of the page. */}
      <div className="border-t pt-4">
        <Button type="button" variant="ghost" className="h-11 w-full text-destructive hover:text-destructive sm:h-8 sm:w-auto" onClick={() => setDeleteOpen(true)}>
          <Trash2 />
          Delete task
        </Button>
      </div>

      {/* Phones: Save stays in reach while the form is long. Desktop keeps the button at the top. */}
      {dirty ? (
        <div className="sticky bottom-3 z-10 rounded-lg border bg-background p-2 shadow-md md:hidden">
          <Button type="button" className="h-11 w-full" onClick={() => void save()}>
            <Save />
            Save task
          </Button>
        </div>
      ) : null}

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={`Delete “${task.title}”?`}
        description="This task and its subtasks will be removed."
        onConfirm={() => {
          dropped.current = true;
          onDelete();
        }}
      />
    </div>
  );
}
