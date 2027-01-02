// src/features/promise-land/components/PromiseLandPage.tsx
// Adopted design (design-lab, 2026-12-30). Differs on purpose: a progress strip (open, due or overdue, done this week) sits above the list; the draw card says how the draw is weighted and confirms a Mark done with the next step; an empty list shows a greyed example, not only a message.
/**
 * Promise Land: add goals and promises to yourself, edit them, track them, and draw one at random.
 * Holds the list in state and replaces it with the full list each server action returns.
 * Errors show next to the part of the page where the action happened. Successful changes are
 * announced through a polite live region for screen-reader users.
 *
 * DOM order is form, draw, list, so on a phone the draw sits right under the form. With room,
 * the draw panel moves into the right column.
 */
"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useTaskStore } from "@/features/tools/tasks/context/tasks-store-context";
import { addPromise, deletePromise, togglePromise, updatePromise } from "../actions";
import { drawRandomOpen } from "../lib/promises";
import { summarizeProgress } from "../lib/progress";
import type { PromiseItem, PromiseKind } from "../types";
import type { PathLink } from "@/features/growth/lib/links";
import { DrawHat } from "./DrawHat";
import { NextStepDialog } from "./NextStepDialog";
import { PathGoals } from "./PathGoals";
import { PromiseForm, type PromiseDraft } from "./PromiseForm";
import { PromiseList } from "./PromiseList";
import { ProgressStrip } from "./ProgressStrip";

interface PromiseLandPageProps {
  initialItems: PromiseItem[];
  /** Local day as YYYY-MM-DD, set by the server so server and client markup match. */
  today: string;
  /** The active My Path, offered as goals. Null or absent when there is none. */
  path?: PathLink | null;
}

export function PromiseLandPage({ initialItems, today, path = null }: PromiseLandPageProps) {
  const [items, setItems] = useState<PromiseItem[]>(initialItems);
  /** Error from adding a new item. Shown above the form. */
  const [formError, setFormError] = useState<string | null>(null);
  /** Error from done, not-done, delete or draw actions. Shown above the list. */
  const [listError, setListError] = useState<string | null>(null);
  const [drawn, setDrawn] = useState<PromiseItem | null>(null);
  const [drawCount, setDrawCount] = useState(0);
  /** Text of the last item marked done, so the draw card can confirm it and point to the next draw. */
  const [lastDone, setLastDone] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editError, setEditError] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  /** The goal or promise being turned into a task. */
  const [stepFor, setStepFor] = useState<PromiseItem | null>(null);
  const taskStore = useTaskStore();

  /** Resolves true when saved, so the form can clear itself. The form keeps the text on failure. */
  async function handleAdd(draft: PromiseDraft): Promise<boolean> {
    const result = await addPromise({
      text: draft.text,
      description: draft.description,
      kind: draft.kind as PromiseKind,
      dueDate: draft.dueDate || null,
    });
    if (result.ok) {
      setItems(result.data);
      setFormError(null);
      setAnnouncement(`Added “${draft.text.trim()}”.`);
      return true;
    }
    setFormError(result.error);
    return false;
  }

  async function handleToggle(id: string) {
    const target = items.find((item) => item.id === id);
    setBusyId(id);
    const result = await togglePromise(id);
    setBusyId(null);
    if (result.ok) {
      setItems(result.data);
      setListError(null);
      setDrawn((current) => (current && current.id === id ? null : current));
      if (target) {
        const message = target.completed ? `“${target.text}” marked not done.` : `“${target.text}” marked done.`;
        setAnnouncement(message);
        setLastDone(target.completed ? null : target.text);
        if (!target.completed) toast.success(message, { duration: 8000, action: { label: "Undo", onClick: () => void undoDone(id) } });
      }
    } else {
      setListError(result.error);
    }
  }

  async function undoDone(id: string) {
    const result = await togglePromise(id);
    if (result.ok) {
      setItems(result.data);
      setLastDone(null);
    } else {
      setListError(result.error);
    }
  }

  async function handleDelete(id: string) {
    if (confirmDeleteId !== id) {
      setConfirmDeleteId(id);
      return;
    }
    const target = items.find((item) => item.id === id);
    setBusyId(id);
    const result = await deletePromise(id);
    setBusyId(null);
    setConfirmDeleteId(null);
    if (result.ok) {
      setItems(result.data);
      setListError(null);
      setDrawn((current) => (current && current.id === id ? null : current));
      setEditingId((current) => (current === id ? null : current));
      if (target) setAnnouncement(`Deleted “${target.text}”.`);
    } else {
      setListError(result.error);
    }
  }

  function handleStartEdit(id: string) {
    setConfirmDeleteId(null);
    setEditError(null);
    setEditingId(id);
  }

  async function handleSaveEdit(id: string, draft: PromiseDraft) {
    setBusyId(id);
    const result = await updatePromise(id, {
      text: draft.text,
      description: draft.description,
      kind: draft.kind as PromiseKind,
      dueDate: draft.dueDate || null,
    });
    setBusyId(null);
    if (result.ok) {
      setItems(result.data);
      setListError(null);
      setEditError(null);
      setEditingId(null);
      const updated = result.data.find((item) => item.id === id);
      if (updated) {
        setDrawn((current) => (current && current.id === id ? updated : current));
        setAnnouncement(`Saved “${updated.text}”.`);
      }
    } else {
      // Keep the edit open with the user's text, so they can fix it and try again.
      setEditError(result.error);
    }
  }

  function handleCancelEdit() {
    setEditingId(null);
    setEditError(null);
  }

  /** Draws a new item. "Not this one" passes the current item so it is left out of the draw. */
  function handleDraw(exclude: string | null) {
    setDrawn(drawRandomOpen(items, today, { exclude }));
    setDrawCount((count) => count + 1);
    setLastDone(null);
  }

  const progress = summarizeProgress(items, today);
  const openCount = progress.open;

  return (
    <div className="@container space-y-6">
      <header className="space-y-1">
        <p className="max-w-2xl text-sm text-muted-foreground">
          The bigger things your tasks are for. Write them down, then turn one into a step you can do today.
        </p>
      </header>

      {/* Polite announcements for screen readers. Visually hidden. */}
      <div role="status" aria-live="polite" className="sr-only">
        {announcement}
      </div>

      {taskStore.saveStatus.state === "error" ? (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-destructive/50 p-3">
          <p className="text-sm">Your new task could not be saved yet. Check your connection.</p>
          <Button type="button" variant="outline" className="h-11 sm:h-8" onClick={taskStore.retrySave}>
            Try again
          </Button>
        </div>
      ) : null}

      {/* Container query: two columns depend on the room left beside the sidebar, not on the window. */}
      <div className="grid gap-6 @3xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 space-y-2 @3xl:col-start-1 @3xl:row-start-1">
          {formError && (
            <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {formError}
            </p>
          )}
          <PromiseForm onAdd={handleAdd} showExamples={items.length === 0} />
          {path ? (
            <PathGoals
              path={path}
              existing={items.map((item) => item.text)}
              onAdd={(text) => handleAdd({ text, description: "", kind: "goal", dueDate: "" })}
            />
          ) : null}
        </div>

        {/* On phones this sits right under the form. On desktop it stays in the right column. */}
        <div className="@3xl:col-start-2 @3xl:row-span-2 @3xl:row-start-1">
          <DrawHat
            openCount={openCount}
            drawn={drawn}
            drawCount={drawCount}
            lastDone={lastDone}
            onDraw={() => handleDraw(null)}
            onSkip={() => handleDraw(drawn?.id ?? null)}
            onComplete={handleToggle}
            onMakeTask={setStepFor}
          />
        </div>

        <div className="min-w-0 space-y-4 @3xl:col-start-1 @3xl:row-start-2">
          {listError && (
            <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {listError}
            </p>
          )}
          {items.length > 0 ? <ProgressStrip progress={progress} /> : null}
          <PromiseList
            items={items}
            today={today}
            busyId={busyId}
            confirmDeleteId={confirmDeleteId}
            editingId={editingId}
            editError={editError}
            onToggle={handleToggle}
            onDelete={handleDelete}
            onCancelDelete={() => setConfirmDeleteId(null)}
            onStartEdit={handleStartEdit}
            onSaveEdit={handleSaveEdit}
            onCancelEdit={handleCancelEdit}
            onMakeTask={setStepFor}
          />
        </div>
      </div>

      {stepFor ? <NextStepDialog item={stepFor} onClose={() => setStepFor(null)} /> : null}
    </div>
  );
}
