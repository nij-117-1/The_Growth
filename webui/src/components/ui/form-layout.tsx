// src/components/ui/form-layout.tsx
/**
 * Shared form layout pieces for tool pages.
 *
 * - FormSection: groups related fields under one legend (a real <fieldset>, so screen readers
 *   announce the group). Optionally collapsible for long forms.
 * - FormSidebar: the input panel beside a result. On desktop (lg and up) it is a sticky column
 *   that can be collapsed to a slim toggle, giving the result the full width. On phones it stacks
 *   above the content and collapses the same way.
 *
 * Both are presentational only. They do not change the form's data, validation, or submit.
 */
"use client";

import { useId, useState, type ReactNode } from "react";
import { ChevronDown, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { cn } from "@/lib/utils";

interface FormSectionProps {
  title: string;
  description?: string;
  children: ReactNode;
  /** Collapse the section behind its title. Use for optional or advanced groups. */
  collapsible?: boolean;
  defaultOpen?: boolean;
  /**
   * Keeps a collapsible section open while true, for example when a field inside it has an
   * error, so the user can always see the problem. The user can still close it once it is false.
   */
  forceOpen?: boolean;
  className?: string;
}

export function FormSection({
  title,
  description,
  children,
  collapsible = false,
  defaultOpen = true,
  forceOpen = false,
  className,
}: FormSectionProps) {
  const [userOpen, setOpen] = useState(defaultOpen);
  const open = forceOpen || userOpen;
  const contentId = useId();

  const header = (
    <>
      <span className="text-sm font-semibold text-foreground">{title}</span>
      {description && <span className="block text-xs text-muted-foreground">{description}</span>}
    </>
  );

  return (
    <fieldset className={cn("min-w-0 space-y-3 border-0 p-0", className)}>
      {collapsible ? (
        <legend className="w-full">
          <button
            type="button"
            aria-expanded={open}
            aria-controls={contentId}
            onClick={() => setOpen((v) => !v)}
            className="flex min-h-11 w-full items-center justify-between gap-2 rounded-md text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-8"
          >
            <span>{header}</span>
            <ChevronDown
              aria-hidden
              className={cn("h-4 w-4 shrink-0 text-muted-foreground transition-transform motion-reduce:transition-none", open && "rotate-180")}
            />
          </button>
        </legend>
      ) : (
        <legend className="space-y-0.5">{header}</legend>
      )}
      <div id={contentId} hidden={collapsible && !open} className="space-y-4">
        {children}
      </div>
    </fieldset>
  );
}

interface FormSidebarProps {
  children: ReactNode;
  /** Accessible name and toggle label, for example "Options". */
  title: string;
  defaultOpen?: boolean;
  /** Content shown under the toggle when the panel is collapsed (desktop rail). */
  collapsedHint?: string;
  className?: string;
}

/**
 * Input panel for a two-column tool page. Collapsing on desktop hides the panel and widens the
 * result; the toggle stays visible so the user can bring it back.
 */
export function FormSidebar({ children, title, defaultOpen = true, collapsedHint, className }: FormSidebarProps) {
  const [open, setOpen] = useState(defaultOpen);
  const panelId = useId();

  return (
    <aside
      aria-label={title}
      className={cn(
        "min-w-0 rounded-xl border border-border bg-card transition-[width] motion-reduce:transition-none",
        "lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)] lg:overflow-y-auto",
        open ? "lg:w-full" : "lg:w-auto lg:self-start",
        className
      )}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
        className="flex min-h-11 w-full items-center justify-between gap-2 rounded-xl px-4 py-3 text-left text-sm font-semibold text-foreground hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="flex items-center gap-2">
          {open ? <PanelLeftClose aria-hidden className="h-4 w-4 text-muted-foreground" /> : <PanelLeftOpen aria-hidden className="h-4 w-4 text-muted-foreground" />}
          {open ? title : collapsedHint ?? title}
        </span>
        <ChevronDown
          aria-hidden
          className={cn("h-4 w-4 text-muted-foreground transition-transform motion-reduce:transition-none lg:hidden", open && "rotate-180")}
        />
      </button>
      <div id={panelId} hidden={!open} className="space-y-5 px-4 pb-4 pt-1">
        {children}
      </div>
    </aside>
  );
}
