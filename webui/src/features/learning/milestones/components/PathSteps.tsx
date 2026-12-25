/** Offers the open checkpoints of My Path as milestones. Nothing is saved until "Add as milestone" is pressed. */
"use client";

import Link from "next/link";
import { Check, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { isListed, type PathLink } from "@/features/growth/lib/links";
import { pathDraft } from "../lib/path-draft";
import { LIMITS, type Milestone, type MilestoneDraft } from "../types";

interface PathStepsProps {
  path: PathLink;
  milestones: readonly Milestone[];
  subjectName: string;
  disabled: boolean;
  onAdd: (draft: MilestoneDraft) => void;
}

export function PathSteps({ path, milestones, subjectName, disabled, onAdd }: PathStepsProps) {
  if (path.openCheckpoints.length === 0) return null;
  const titles = milestones.map((m) => m.title);
  const criteria = milestones.map((m) => m.criterion);

  return (
    <details className="rounded-xl border border-border bg-card">
      <summary className="min-h-11 cursor-pointer rounded-xl px-4 py-3 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring">
        From My Path{path.stageTitle ? `: ${path.stageTitle}` : ""}
      </summary>
      <div className="space-y-2 px-4 pb-4">
        <p className="text-xs text-muted-foreground break-words">
          Checkpoints for “{path.goal}”. Adding one puts it on your {subjectName} ladder, where you can edit it.
        </p>
        <ul className="divide-y divide-border">
          {path.openCheckpoints.map((text, index) => {
            const draft = pathDraft(text, path.field);
            const added = isListed(text, titles, LIMITS.title) || isListed(draft.criterion, criteria, LIMITS.criterion);
            return (
              <li key={index} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <p className="min-w-0 flex-1 text-sm break-words">{text}</p>
                {added ? (
                  <span className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Check className="size-4" aria-hidden="true" />
                    On your ladder
                  </span>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    className="min-h-11 md:min-h-8"
                    disabled={disabled}
                    aria-label={`Add as milestone: ${text}`}
                    onClick={() => onAdd(draft)}
                  >
                    <Plus className="mr-1.5 h-4 w-4" aria-hidden />
                    Add as milestone
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
        <Link href="/path" className="inline-flex min-h-11 items-center text-sm text-primary underline-offset-4 hover:underline md:min-h-0">
          Open My Path
        </Link>
      </div>
    </details>
  );
}
