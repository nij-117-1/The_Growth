// src/features/promise-land/components/PromiseLandPage.tsx
/**
 * Promise Land: add goals and promises to yourself, edit them, track them, and draw one at random.
 * Holds the list in state and replaces it with the full list each server action returns.
 * Errors show next to the part of the page where the action happened. Successful changes are
 * announced through a polite live region for screen-reader users.
 *
 * DOM order is form, draw, list, so on a phone the draw sits right under the form. On desktop
 * the draw panel moves into the right column.
 */
"use client";

import { useMemo, useState } from "react";
import { Target } from "lucide-react";
import { PageHeader } from "@/features/common/components/page-header";
import { addPromise, deletePromise, togglePromise, updatePromise } from "../actions";
import { drawRandomOpen, summarizeDue } from "../lib/promises";
import type { PromiseItem, PromiseKind } from "../types";
import { DrawHat } from "./DrawHat";
import { DueStrip } from "./DueStrip";
import { PromiseForm, type PromiseDraft } from "./PromiseForm";
import { PromiseList } from "./PromiseList";

interface PromiseLandPageProps {
  initialItems: PromiseItem[];
  /** Local day as YYYY-MM-DD, set by the server so server and client markup match. */
  today: string;
}

export function PromiseLandPage({ initialItems, today }: PromiseLandPageProps) {
  const [items, setItems] = useState<PromiseItem[]>(initialItems);
  /** Error from adding a new item. Shown above the form. */
  const [formError, setFormError] = useState<string | null>(null);
  /** Error from done, not-done, delete or draw actions. Shown above the list. */
  const [listError, setListError] = useState<string | null>(null);
  const [drawn, setDrawn] = useState<PromiseItem | null>(null);
  const [drawCount, setDrawCount] = useState(0);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editError, setEditError] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");

  const dueSummary = useMemo(() => summarizeDue(items, today), [items, today]);

  /** Resolves true when saved, so the form can clear itself. The form keeps the text on failure. */
  async function handleAdd(draft: PromiseDraft): Promise<boolean> {
    const result = await addPromise({
      text: draft.text,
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
        setAnnouncement(target.completed ? `“${target.text}” marked not done.` : `“${target.text}” marked done.`);
      }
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
  }

  const openCount = items.filter((item) => !item.completed).length;

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Target}
        title="Promise Land"
        description="Write the goals you are working toward and the promises you have made to yourself. Draw one at random when you need a push."
      />

      {/* Polite announcements for screen readers. Visually hidden. */}
      <div role="status" aria-live="polite" className="sr-only">
        {announcement}
      </div>

      <DueStrip summary={dueSummary} today={today} busyId={busyId} onComplete={handleToggle} />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 space-y-2 lg:col-start-1 lg:row-start-1">
          {formError && (
            <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {formError}
            </p>
          )}
          <PromiseForm onAdd={handleAdd} />
        </div>

        {/* On phones this sits right under the form. On desktop it stays in the right column. */}
        <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <DrawHat
            openCount={openCount}
            drawn={drawn}
            drawCount={drawCount}
            onDraw={() => handleDraw(null)}
            onSkip={() => handleDraw(drawn?.id ?? null)}
            onComplete={handleToggle}
          />
        </div>

        <div className="min-w-0 space-y-2 lg:col-start-1 lg:row-start-2">
          {listError && (
            <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {listError}
            </p>
          )}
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
          />
        </div>
      </div>
    </div>
  );
}
