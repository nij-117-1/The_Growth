// src/features/practice/testing-portal/components/forms/MoreOptions.tsx
/**
 * Folds the settings that have good defaults, so each form starts with only
 * what the user must type. The summary shows the current values, and the panel
 * opens by itself when one of its fields has a validation error.
 */
"use client";

import { useState, type ReactNode } from "react";
import { Disclosure } from "@/features/practice/components/Disclosure";

interface MoreOptionsProps {
  /** Current values, shown while folded. */
  summary: (string | undefined)[];
  hasError?: boolean;
  children: ReactNode;
}

export function MoreOptions({ summary, hasError = false, children }: MoreOptionsProps) {
  const text = summary.filter(Boolean).join(" · ").replace(/_/g, " ");
  // Latched, so the panel does not snap shut while the user is fixing the field.
  const [hadError, setHadError] = useState(hasError);
  if (hasError && !hadError) setHadError(true);
  return (
    <Disclosure
      defaultOpen={hadError}
      className="bg-muted/30 max-lg:[&>summary]:min-h-11"
      title={
        <span className="flex min-w-0 items-baseline gap-2">
          <span className="shrink-0">More options</span>
          <span className="truncate text-xs font-normal text-muted-foreground">{text}</span>
        </span>
      }
    >
      <div className="space-y-4">{children}</div>
    </Disclosure>
  );
}
