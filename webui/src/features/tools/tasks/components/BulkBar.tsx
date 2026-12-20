// src/features/tools/tasks/components/BulkBar.tsx
/** Actions for the tasks selected in a list: complete or reopen, move to a date, delete. */
"use client";

import { CalendarDays, Check, RotateCcw, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

export interface BulkDateOption {
  value: string;
  label: string;
  dueDate: string | null;
}

interface BulkBarProps {
  count: number;
  markDone: boolean;
  options: BulkDateOption[];
  onComplete: () => void;
  onReschedule: (dueDate: string | null) => void;
  onDelete: () => void;
  onCancel: () => void;
}

export function BulkBar({ count, markDone, options, onComplete, onReschedule, onDelete, onCancel }: BulkBarProps) {
  const none = count === 0;
  return (
    <div
      role="region"
      aria-label="Actions for selected tasks"
      className="sticky top-[calc(var(--navbar-height)+0.5rem)] z-10 flex flex-wrap items-center gap-2 rounded-lg border bg-background p-3 shadow-md"
    >
      <p role="status" className="mr-auto text-sm font-medium">
        {count === 0 ? "Select tasks to act on them" : `${count} selected`}
      </p>
      <Button type="button" variant="outline" className="h-11 sm:h-8" disabled={none} onClick={onComplete}>
        {markDone ? <Check /> : <RotateCcw />}
        {markDone ? "Complete" : "Reopen"}
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button type="button" variant="outline" className="h-11 sm:h-8" disabled={none}>
            <CalendarDays />
            Move to
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {options.map((option) => (
            <DropdownMenuItem key={option.value} onSelect={() => onReschedule(option.dueDate)}>
              {option.label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      <Button type="button" variant="outline" className="h-11 text-destructive sm:h-8" disabled={none} onClick={onDelete}>
        <Trash2 />
        Delete
      </Button>
      <Button type="button" variant="ghost" className="h-11 sm:h-8" onClick={onCancel}>
        <X />
        Cancel
      </Button>
    </div>
  );
}
