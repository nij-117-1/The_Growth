/**
 * Phone-only (below 768px) show/hide wrappers for the trace screens. From md up
 * they add no visible structure, so the desktop layout is unchanged.
 */
"use client";

import { useId, useState, type ReactNode } from "react";
import { ChevronDown, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Search stays visible; the other filters open from a button. Hidden fields still submit with the form. */
export function PhoneFilters({ search, activeCount, children }: { search: ReactNode; activeCount: number; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();

  return (
    <>
      <div className="flex items-end gap-2 md:contents">
        {search}
        <Button
          type="button"
          variant="outline"
          className="h-11 md:hidden"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((value) => !value)}
        >
          <SlidersHorizontal aria-hidden="true" />
          Filters{activeCount > 0 ? ` (${activeCount})` : ""}
        </Button>
      </div>
      <div id={panelId} className={cn("grid gap-3 md:contents", !open && "max-md:hidden")}>
        {children}
      </div>
    </>
  );
}

/** A stat grid where items marked secondary are hidden on phones until asked for. */
export function PhoneStatList({ children, className }: { children: ReactNode; className: string }) {
  const [open, setOpen] = useState(false);
  const listId = useId();

  return (
    <div>
      <dl id={listId} data-open={open} className={cn("group/stats", className)}>
        {children}
      </dl>
      <Button
        type="button"
        variant="ghost"
        className="mt-1 h-11 w-full md:hidden"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((value) => !value)}
      >
        {open ? "Fewer details" : "More details"}
        <ChevronDown className={cn(open && "rotate-180")} aria-hidden="true" />
      </Button>
    </div>
  );
}
