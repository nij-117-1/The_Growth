// Adopted design (design-lab, 2027-01-02). Differs on purpose: a library of named checklists (master and detail: a list beside the open checklist on desktop, and one at a time on phones); "Start again" keeps the sections and items and counts finished runs instead of wiping the list; sections hold items and subsections, each with its own count; each new item goes straight into the group it belongs to. Detail view: sections and subsections fold, and finished ones start folded; done items are struck through and the next item is highlighted; add-subsection and add-section forms are folded away; removing an item is an icon with a second tap, not a text button on every row. Layout and colours are the app's own.
"use client";

import { useState } from "react";
import { ErrorState } from "@/features/common/components/states";
import { LIMITS, listCount, type ChecklistStore } from "../lib/model";
import type { ChecklistChange } from "../lib/schema";
import { changeChecklistsAction } from "../lib/actions";
import { AddForm } from "./AddForm";
import { ChecklistDetail } from "./ChecklistDetail";

export function ChecklistsApp({ initial }: { initial: ChecklistStore }) {
  const [store, setStore] = useState(initial);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState<(() => void) | null>(null);
  const selected = store.lists.find((l) => l.id === selectedId) ?? null;
  const listsFull = store.lists.length >= LIMITS.lists;

  const run = async (change: ChecklistChange, done?: () => void): Promise<void> => {
    setPending(true);
    setError("");
    setRetry(null);
    const fail = (message: string) => {
      setError(message);
      setRetry(() => () => void run(change, done));
    };
    try {
      const result = await changeChecklistsAction(change);
      if (!result.ok) return fail(result.error);
      setStore(result.data);
      if (change.type === "add-list") setSelectedId(result.data.lists.at(-1)?.id ?? null);
      done?.();
    } catch {
      fail("Could not save. Check your connection and try again.");
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold">Checklists</h1>
        <p className="text-sm text-muted-foreground">Make one for a trip, a move, or any job you repeat. Start again when you need it next time.</p>
      </header>
      {error && <ErrorState message={error} onRetry={retry ?? undefined} />}

      <div className="md:grid md:grid-cols-[18rem_minmax(0,1fr)] md:items-start md:gap-4">
        <aside aria-label="Your checklists" className={`${selected ? "hidden md:block" : ""} space-y-3`}>
          {store.lists.length === 0 && <p className="text-sm text-muted-foreground">No checklists yet. Make one below.</p>}
          <ul className="space-y-2">
            {store.lists.map((list) => {
              const { done, total } = listCount(list);
              const percent = total ? Math.round((done / total) * 100) : 0;
              const current = list.id === selectedId;
              return (
                <li key={list.id}>
                  <button
                    type="button"
                    aria-current={current ? "true" : undefined}
                    onClick={() => setSelectedId(list.id)}
                    className={`block min-h-11 w-full space-y-2 rounded-xl border p-3 text-left transition-colors ${current ? "border-primary bg-primary/5" : "border-border bg-card hover:bg-muted/50"}`}
                  >
                    <span className="block break-words font-medium">{list.title}</span>
                    <span className="block text-xs text-muted-foreground">
                      {done} of {total} ready{list.finished > 0 ? ` · finished ${list.finished === 1 ? "once" : `${list.finished} times`}` : ""}
                    </span>
                    <span className="block h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                      <span className="block h-full rounded-full bg-primary" style={{ width: `${percent}%` }} />
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="space-y-1 rounded-xl border border-border bg-card p-3">
            <h2 className="text-sm font-semibold">New checklist</h2>
            <AddForm
              label="New checklist name"
              placeholder="e.g. Trip to Lisbon"
              button="Add"
              disabled={pending || listsFull}
              maxLength={LIMITS.titleLength}
              onAdd={(title, done) => void run({ type: "add-list", title }, done)}
            />
            {listsFull && <p className="pt-1 text-xs text-muted-foreground">You can keep {LIMITS.lists} checklists. Delete one to make another.</p>}
          </div>
        </aside>

        <div className={`${selected ? "" : "hidden md:block"} min-w-0`}>
          {selected ? (
            <ChecklistDetail
              key={selected.id}
              list={selected}
              pending={pending}
              run={(change, done) => void run(change, done)}
              onBack={() => setSelectedId(null)}
              onDeleted={() => setSelectedId(null)}
            />
          ) : (
            <p className="rounded-xl border border-dashed border-border p-6 text-sm text-muted-foreground">Pick a checklist on the left, or make a new one.</p>
          )}
        </div>
      </div>
    </div>
  );
}
