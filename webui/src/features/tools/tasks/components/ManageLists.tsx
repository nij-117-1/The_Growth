// src/features/tools/tasks/components/ManageLists.tsx
/** Create, rename, and delete projects and labels. Deleting one removes it from the tasks that use it. */
"use client";

import { useState } from "react";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { VoiceInput } from "@/features/voice";
import type { TaskStore } from "../hooks/useTasks";
import type { NamedItem } from "../types";
import { ConfirmDialog } from "./ConfirmDialog";

export function ManageLists({ store, onBack }: { store: TaskStore; onBack: () => void }) {
  return (
    <div className="mx-auto w-full max-w-4xl space-y-4">
      <Button type="button" variant="ghost" className="h-11 sm:h-8" onClick={onBack} aria-label="Back to tasks">
        <ArrowLeft />
        Back to tasks
      </Button>
      <div className="grid gap-4 md:grid-cols-2">
        <NamedListPanel
          title="Projects"
          noun="project"
          hint="Group tasks, like Work or Home."
          items={store.projects}
          onAdd={store.addProject}
          onRename={store.renameProject}
          onRemove={store.removeProject}
        />
        <NamedListPanel
          title="Labels"
          noun="label"
          hint="Tag tasks across projects."
          items={store.labels}
          onAdd={store.addLabel}
          onRename={store.renameLabel}
          onRemove={store.removeLabel}
        />
      </div>
    </div>
  );
}

interface NamedListPanelProps {
  title: string;
  noun: "project" | "label";
  hint: string;
  items: NamedItem[];
  onAdd: (name: string) => void;
  onRename: (id: string, name: string) => void;
  onRemove: (id: string) => void;
}

function NamedListPanel({ title, noun, hint, items, onAdd, onRename, onRemove }: NamedListPanelProps) {
  const [name, setName] = useState("");
  const trimmed = name.trim();

  function add() {
    if (!trimmed) return;
    onAdd(trimmed);
    setName("");
  }

  return (
    <Card>
      <CardContent className="space-y-4">
        <div>
          <h2 className="text-base font-semibold">{title}</h2>
          <p className="text-xs text-muted-foreground">{hint}</p>
        </div>
        <form
          className="flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            add();
          }}
        >
          <VoiceInput wrapperClassName="min-w-0 flex-1"
            value={name}
            className="h-11 md:h-8"
            maxLength={60}
            aria-label={`New ${noun}`}
            placeholder={`New ${noun}`}
            onChange={(event) => setName(event.target.value)}
          />
          <Button type="submit" variant="outline" className="h-11 sm:h-8" disabled={!trimmed}>
            <Plus />
            Add {noun}
          </Button>
        </form>
        {items.length === 0 ? <p className="text-xs text-muted-foreground">No {title.toLowerCase()} yet.</p> : null}
        {items.map((item) => (
          <NamedRow
            key={`${item.id}:${item.name}`}
            item={item}
            noun={noun}
            onRename={(next) => onRename(item.id, next)}
            onRemove={() => onRemove(item.id)}
          />
        ))}
      </CardContent>
    </Card>
  );
}

function NamedRow({
  item,
  noun,
  onRename,
  onRemove,
}: {
  item: NamedItem;
  noun: "project" | "label";
  onRename: (name: string) => void;
  onRemove: () => void;
}) {
  const [draft, setDraft] = useState(item.name);
  const [confirmOpen, setConfirmOpen] = useState(false);

  function commit() {
    const next = draft.trim();
    if (!next) {
      setDraft(item.name);
      return;
    }
    if (next !== item.name) onRename(next);
  }

  return (
    <div className="flex items-center gap-2">
      <VoiceInput wrapperClassName="min-w-0 flex-1"
        value={draft}
        className="h-11 md:h-8"
        maxLength={60}
        aria-label={`Name of ${noun} ${item.name}`}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === "Enter") commit();
        }}
      />
      <Button type="button" variant="ghost" size="icon" className="size-11 shrink-0 sm:size-8" onClick={() => setConfirmOpen(true)} aria-label={`Delete ${noun} ${item.name}`}>
        <Trash2 className="text-destructive" />
      </Button>
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={`Delete ${noun} “${item.name}”?`}
        description={
          noun === "project" ? "Its tasks stay on your list without a project." : "It will be removed from every task."
        }
        onConfirm={onRemove}
      />
    </div>
  );
}
