// src/features/learning/explainer/components/OptionalFields.tsx
/**
 * "More options" disclosure for optional form fields. Keeps long forms short
 * on phones: required fields stay visible, the rest open on demand. Children
 * stay mounted when closed, so react-hook-form values are never lost.
 */
"use client";

import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

interface OptionalFieldsProps {
  children: ReactNode;
  label?: string;
  /** Start open (e.g. when a saved draft already has optional values). */
  defaultOpen?: boolean;
}

export function OptionalFields({ children, label = "More options", defaultOpen = false }: OptionalFieldsProps) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="rounded-lg border border-border/70">
      <button
        type="button"
        className="flex min-h-11 w-full items-center justify-between gap-2 rounded-lg px-3 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        {label}
        <ChevronDown className={cn("h-4 w-4 text-muted-foreground transition-transform", open && "rotate-180")} />
      </button>
      <div hidden={!open} className="space-y-4 border-t border-border/70 p-3">
        {children}
      </div>
    </div>
  );
}
