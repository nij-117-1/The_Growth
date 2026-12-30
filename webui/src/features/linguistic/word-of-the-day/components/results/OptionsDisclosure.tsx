/**
 * "Choose a style or theme" as a native disclosure, closed by default so the main button sits
 * right under the language pair. Opens by itself when a saved choice is not the default or a field
 * has an error, so a hidden value or message is never out of sight. Children stay mounted when
 * closed, so form values are kept.
 */
"use client";

import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";

interface OptionsDisclosureProps {
  label: string;
  /** True when the options hold a non-default value or an error that must be seen. */
  needsAttention: boolean;
  children: ReactNode;
}

export function OptionsDisclosure({ label, needsAttention, children }: OptionsDisclosureProps) {
  // null until the learner toggles it; after that their choice wins.
  const [manual, setManual] = useState<boolean | null>(null);
  const open = manual ?? needsAttention;

  return (
    <details
      open={open}
      onToggle={(event) => setManual(event.currentTarget.open)}
      className="group rounded-lg border border-border/70"
    >
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 rounded-lg px-3 text-left text-sm font-medium outline-none hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
        {label}
        <ChevronDown className="size-4 text-muted-foreground transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden />
      </summary>
      <div className="space-y-4 border-t border-border/70 p-3">{children}</div>
    </details>
  );
}
