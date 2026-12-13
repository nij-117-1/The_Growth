// src/features/learning/roadmap/components/SubtopicItem.tsx
/**
 * A single subpoint row: done checkbox, title, inline rename, and delete.
 */
"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Pencil, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { RoadmapSubtopic } from "../types";
import { InlineEditForm } from "./InlineEditForm";

interface SubtopicItemProps {
  subtopic: RoadmapSubtopic;
  disabled?: boolean;
  onToggle: () => void;
  onRename: (title: string) => void;
  onDelete: () => void;
}

export function SubtopicItem({
  subtopic,
  disabled,
  onToggle,
  onRename,
  onDelete,
}: SubtopicItemProps) {
  const [editing, setEditing] = useState(false);

  return (
    <li className="group flex min-h-11 items-center gap-2 rounded-md px-2 py-1.5 hover:bg-muted/40 sm:min-h-9">
      <label className="flex size-11 shrink-0 cursor-pointer items-center justify-center sm:size-6">
        <Checkbox
          checked={subtopic.done}
          disabled={disabled}
          onCheckedChange={onToggle}
          aria-label={`Mark "${subtopic.title}" done`}
        />
      </label>
      {editing ? (
        <InlineEditForm
          initialValue={subtopic.title}
          onSave={(title) => {
            onRename(title);
            setEditing(false);
          }}
          onCancel={() => setEditing(false)}
          disabled={disabled}
        />
      ) : (
        <>
          <span
            className={cn(
              "min-w-0 flex-1 text-sm",
              subtopic.done && "text-muted-foreground line-through"
            )}
          >
            {subtopic.title}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Rename subtopic"
            disabled={disabled}
            onClick={() => setEditing(true)}
            className="size-11 transition-opacity focus-visible:opacity-100 sm:size-7 [@media(hover:hover)]:sm:opacity-0 [@media(hover:hover)]:sm:group-hover:opacity-100"
          >
            <Pencil className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Delete subtopic"
            disabled={disabled}
            onClick={() => {
              if (window.confirm(`Delete subpoint "${subtopic.title}"?`)) onDelete();
            }}
            className="size-11 transition-opacity focus-visible:opacity-100 sm:size-7 [@media(hover:hover)]:sm:opacity-0 [@media(hover:hover)]:sm:group-hover:opacity-100"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </>
      )}
    </li>
  );
}
