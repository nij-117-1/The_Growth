// src/features/tools/components/OptionalSection.tsx
/**
 * Collapsible group for secondary form fields. The header shows a short
 * summary of the current values, so a collapsed section still tells the user
 * what will be sent. Starts open on desktop (room to see everything) and
 * closed on phones (keeps the input dock short).
 */
"use client";

import { useId, useState, useSyncExternalStore, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

interface OptionalSectionProps {
  title: string;
  summary: string;
  children: ReactNode;
  disabled?: boolean;
}

const DESKTOP_QUERY = "(min-width: 1024px)";

function subscribeToDesktop(onChange: () => void) {
  const query = window.matchMedia(DESKTOP_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}
const isDesktop = () => window.matchMedia(DESKTOP_QUERY).matches;
const isDesktopOnServer = () => false;

export function OptionalSection({ title, summary, children, disabled }: OptionalSectionProps) {
  // null = the user has not toggled yet, so the viewport decides the default.
  const [userOpen, setUserOpen] = useState<boolean | null>(null);
  const desktop = useSyncExternalStore(subscribeToDesktop, isDesktop, isDesktopOnServer);
  const open = userOpen ?? desktop;
  const panelId = useId();

  return (
    <div className="rounded-lg border border-border">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        disabled={disabled}
        onClick={() => setUserOpen(!open)}
        className="flex min-h-11 w-full items-start justify-between gap-3 rounded-lg px-3 py-2.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
      >
        <span className="min-w-0 space-y-0.5">
          <span className="block text-sm font-medium">{title}</span>
          <span className="block truncate text-xs text-muted-foreground">{summary}</span>
        </span>
        <ChevronDown
          aria-hidden
          className={cn("mt-0.5 h-4 w-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")}
        />
      </button>
      <div id={panelId} hidden={!open} className="space-y-4 border-t border-border px-3 py-3">
        {children}
      </div>
    </div>
  );
}
