// src/features/learning/roadmap/components/SubtopicItem.tsx
/**
 * One subpoint row at any depth: done checkbox, title, inline rename, add child, and delete.
 * Children render below it, indented, using the same component.
 */
"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { RoadmapSubtopic } from "../types";
import { nodeDomId, type NodeOps, type NodePath } from "../lib/tree";
import { AddPointForm } from "./AddPointForm";
import { InlineEditForm } from "./InlineEditForm";
import { ConfirmDeleteDialog } from "./ConfirmDeleteDialog";

interface SubtopicItemProps {
  subtopic: RoadmapSubtopic;
  /** Path from the main point down to this subpoint, including its own id. */
  path: NodePath;
  ops: NodeOps;
  /** Id of the point to highlight after "Continue", at any depth. */
  highlightId?: string | null;
  disabled?: boolean;
}

export function SubtopicItem({ subtopic, path, ops, highlightId = null, disabled }: SubtopicItemProps) {
  const [editing, setEditing] = useState(false);
  const [adding, setAdding] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  // Phones show one "more" button per row, which opens a labelled action row below it.
  const [menuOpen, setMenuOpen] = useState(false);
  const highlighted = highlightId === subtopic.id;

  return (
    <li id={nodeDomId(subtopic.id)} className="scroll-mt-40 space-y-0.5">
      <div
        className={cn(
          "group flex min-h-11 flex-wrap items-center gap-2 rounded-md px-2 py-1.5 hover:bg-muted/40 md:min-h-9",
          highlighted && "bg-primary/10 ring-2 ring-primary",
          subtopic.done && !highlighted && "bg-primary/10",
          "max-md:flex-nowrap max-md:gap-1 max-md:px-0",
        )}
      >
        <label className="flex size-11 shrink-0 cursor-pointer items-center justify-center md:size-6">
          <Checkbox
            checked={subtopic.done}
            disabled={disabled}
            onCheckedChange={() => ops.toggle(path)}
            aria-label={`Mark "${subtopic.title}" done`}
          />
        </label>
        {editing ? (
          <InlineEditForm
            initialValue={subtopic.title}
            onSave={(title) => {
              ops.rename(path, title);
              setEditing(false);
            }}
            onCancel={() => setEditing(false)}
            disabled={disabled}
          />
        ) : (
          <>
            <span
              className={cn(
                "min-w-[8rem] flex-1 text-sm max-md:min-w-0 max-md:break-words",
                subtopic.done && "text-muted-foreground line-through"
              )}
            >
              {subtopic.title}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={`Options for ${subtopic.title}`}
              aria-expanded={menuOpen}
              disabled={disabled}
              onClick={() => setMenuOpen((value) => !value)}
              className="size-11 md:hidden"
            >
              <MoreHorizontal className="h-4 w-4" />
            </Button>
            <div className="flex shrink-0 items-center max-md:hidden">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={`Add subpoint under ${subtopic.title}`}
                aria-expanded={adding}
                disabled={disabled}
                onClick={() => setAdding((value) => !value)}
                className="size-11 transition-opacity opacity-70 hover:opacity-100 focus-visible:opacity-100 md:size-7"
              >
                <Plus className="h-3.5 w-3.5" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={`Rename ${subtopic.title}`}
                disabled={disabled}
                onClick={() => setEditing(true)}
                className="size-11 transition-opacity opacity-70 hover:opacity-100 focus-visible:opacity-100 md:size-7"
              >
                <Pencil className="h-3.5 w-3.5" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={`Delete ${subtopic.title}`}
                disabled={disabled}
                onClick={() => setConfirmingDelete(true)}
                className="size-11 transition-opacity opacity-70 hover:opacity-100 focus-visible:opacity-100 md:size-7"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          </>
        )}
      </div>

      {menuOpen && !editing && (
        <div className="grid grid-cols-3 gap-2 pb-1 pl-11 md:hidden">
          <Button
            type="button"
            variant="outline"
            className="h-11 px-1"
            disabled={disabled}
            onClick={() => {
              setMenuOpen(false);
              setAdding(true);
            }}
          >
            <Plus className="h-3.5 w-3.5" /> Add
          </Button>
          <Button
            type="button"
            variant="outline"
            className="h-11 px-1"
            disabled={disabled}
            onClick={() => {
              setMenuOpen(false);
              setEditing(true);
            }}
          >
            <Pencil className="h-3.5 w-3.5" /> Rename
          </Button>
          <Button
            type="button"
            variant="outline"
            className="h-11 px-1 text-destructive"
            disabled={disabled}
            onClick={() => {
              setMenuOpen(false);
              setConfirmingDelete(true);
            }}
          >
            <Trash2 className="h-3.5 w-3.5" /> Delete
          </Button>
        </div>
      )}

      {subtopic.subtopics.length > 0 && (
        <ul className="ml-4 space-y-0.5 border-l border-border pl-2 max-md:ml-2 max-md:pl-1">
          {subtopic.subtopics.map((child) => (
            <SubtopicItem
              key={child.id}
              subtopic={child}
              path={[...path, child.id]}
              ops={ops}
              highlightId={highlightId}
              disabled={disabled}
            />
          ))}
        </ul>
      )}

      {adding && (
        <div className="ml-4 border-l border-border pl-2 max-md:ml-2">
          <AddPointForm
            placeholder="Add a subpoint…"
            submitLabel="Add"
            disabled={disabled}
            autoFocus
            onSubmit={(title) => {
              ops.add(path, title);
              setAdding(false);
            }}
          />
        </div>
      )}

      <ConfirmDeleteDialog
        open={confirmingDelete}
        onOpenChange={setConfirmingDelete}
        title={subtopic.title}
        onConfirm={() => ops.remove(path)}
      />
    </li>
  );
}
