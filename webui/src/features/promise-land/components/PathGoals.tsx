/** Offers the active My Path goal and checkpoints as goals. Nothing is saved until "Add as goal" is pressed. */
"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { isListed, type PathLink } from "@/features/growth/lib/links";

interface PathGoalsProps {
  path: PathLink;
  existing: string[];
  /** Saves one goal. Resolves true when saved; the page shows the error otherwise. */
  onAdd: (text: string) => Promise<boolean>;
}

export function PathGoals({ path, existing, onAdd }: PathGoalsProps) {
  const [busy, setBusy] = useState<string | null>(null);
  const rows = [
    { label: "Your path goal", text: path.goal },
    ...path.openCheckpoints.map((text) => ({ label: "Checkpoint", text })),
  ];

  async function add(text: string) {
    setBusy(text);
    try {
      await onAdd(text);
    } finally {
      setBusy(null);
    }
  }

  return (
    <details className="rounded-xl border border-border bg-card">
      <summary className="min-h-11 cursor-pointer rounded-xl px-4 py-3 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring">
        From My Path{path.stageTitle ? `: ${path.stageTitle}` : ""}
      </summary>
      <div className="space-y-2 px-4 pb-4">
        <ul className="divide-y divide-border">
          {rows.map((row, index) => (
            <li key={index} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <p className="min-w-0 flex-1 text-sm break-words">
                <span className="block text-xs text-muted-foreground">{row.label}</span>
                {row.text}
              </p>
              {isListed(row.text, existing) ? (
                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Check className="size-4" aria-hidden="true" />
                  In your list
                </span>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  className="h-11 sm:h-8"
                  disabled={busy !== null}
                  aria-label={`Add as goal: ${row.text}`}
                  onClick={() => void add(row.text)}
                >
                  <Plus className="size-4" aria-hidden="true" />
                  {busy === row.text ? "Adding…" : "Add as goal"}
                </Button>
              )}
            </li>
          ))}
        </ul>
        <Link href="/path" className="inline-flex min-h-11 items-center text-sm text-primary underline-offset-4 hover:underline sm:min-h-0">
          Open My Path
        </Link>
      </div>
    </details>
  );
}
