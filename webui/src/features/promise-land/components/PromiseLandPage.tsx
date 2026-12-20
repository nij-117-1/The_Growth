// src/features/promise-land/components/PromiseLandPage.tsx
/**
 * Promise Land: add goals and promises to yourself, track them, and draw one at random.
 * Holds the list in state and replaces it with the full list each server action returns.
 */
"use client";

import { useState } from "react";
import { Target } from "lucide-react";
import { PageHeader } from "@/features/common/components/page-header";
import { addPromise, deletePromise, togglePromise } from "../actions";
import { drawRandomOpen } from "../lib/promises";
import type { PromiseItem, PromiseKind } from "../types";
import { PromiseForm, type PromiseDraft } from "./PromiseForm";
import { PromiseList } from "./PromiseList";
import { DrawHat } from "./DrawHat";

interface PromiseLandPageProps {
  initialItems: PromiseItem[];
  /** Local day as YYYY-MM-DD, set by the server so server and client markup match. */
  today: string;
}

export function PromiseLandPage({ initialItems, today }: PromiseLandPageProps) {
  const [items, setItems] = useState<PromiseItem[]>(initialItems);
  const [error, setError] = useState<string | null>(null);
  const [drawn, setDrawn] = useState<PromiseItem | null>(null);
  const [drawCount, setDrawCount] = useState(0);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  /** Resolves true when saved, so the form can clear itself. The form keeps the text on failure. */
  async function handleAdd(draft: PromiseDraft): Promise<boolean> {
    const result = await addPromise({
      text: draft.text,
      kind: draft.kind as PromiseKind,
      dueDate: draft.dueDate || null,
    });
    if (result.ok) {
      setItems(result.data);
      setError(null);
      return true;
    }
    setError(result.error);
    return false;
  }

  async function handleToggle(id: string) {
    setBusyId(id);
    const result = await togglePromise(id);
    setBusyId(null);
    if (result.ok) {
      setItems(result.data);
      setError(null);
      setDrawn((current) => (current && current.id === id ? null : current));
    } else {
      setError(result.error);
    }
  }

  async function handleDelete(id: string) {
    if (confirmDeleteId !== id) {
      setConfirmDeleteId(id);
      return;
    }
    setBusyId(id);
    const result = await deletePromise(id);
    setBusyId(null);
    setConfirmDeleteId(null);
    if (result.ok) {
      setItems(result.data);
      setError(null);
      setDrawn((current) => (current && current.id === id ? null : current));
    } else {
      setError(result.error);
    }
  }

  function handleDraw() {
    setDrawn(drawRandomOpen(items));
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

      {error && (
        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        <div className="min-w-0 space-y-6">
          <PromiseForm onAdd={handleAdd} />
          <PromiseList
            items={items}
            today={today}
            busyId={busyId}
            confirmDeleteId={confirmDeleteId}
            onToggle={handleToggle}
            onDelete={handleDelete}
            onCancelDelete={() => setConfirmDeleteId(null)}
          />
        </div>

        <DrawHat
          openCount={openCount}
          drawn={drawn}
          drawCount={drawCount}
          onDraw={handleDraw}
          onComplete={handleToggle}
        />
      </div>
    </div>
  );
}
