// src/features/learning/roadmap/components/MainPointItem.tsx
/**
 * A main point row with expand/collapse. Expanding reveals the subtopics (and
 * the milestone when one exists), plus AI "Generate subpoints" and manual add.
 */
"use client";

import { useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  ChevronDown,
  ChevronRight,
  Flag,
  Loader2,
  Pencil,
  Sparkles,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { RoadmapMainPoint } from "../types";
import { nodeDomId, type NodeOps } from "../lib/tree";
import { SubtopicItem } from "./SubtopicItem";
import { AddPointForm } from "./AddPointForm";
import { InlineEditForm } from "./InlineEditForm";
import { ConfirmDeleteDialog } from "./ConfirmDeleteDialog";
import type { RoadmapSubtopic } from "../types";

/** Counts every subpoint under the given list, at any depth, and how many are done. */
function countDescendants(nodes: RoadmapSubtopic[]): { total: number; done: number } {
  return nodes.reduce(
    (acc, node) => {
      const inner = countDescendants(node.subtopics);
      return {
        total: acc.total + 1 + inner.total,
        done: acc.done + (node.done ? 1 : 0) + inner.done,
      };
    },
    { total: 0, done: 0 },
  );
}

interface MainPointItemProps {
  point: RoadmapMainPoint;
  index: number;
  expanded: boolean;
  generating: boolean;
  /** True while another point is generating. */
  generateBlocked?: boolean;
  ops: NodeOps;
  /** Id of the point to highlight after "Continue", at any depth. */
  highlightId: string | null;
  onToggleExpand: () => void;
  onGenerateSubtopics: () => void;
}

export function MainPointItem({
  point,
  index,
  expanded,
  generating,
  generateBlocked,
  ops,
  highlightId,
  onToggleExpand,
  onGenerateSubtopics,
}: MainPointItemProps) {
  const [editing, setEditing] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [confirmingRegenerate, setConfirmingRegenerate] = useState(false);
  const path = [point.id];
  const confirmDelete = () => setConfirmingDelete(true);
  const existing = countDescendants(point.subtopics);

  const handleGenerateClick = () => {
    // Generating replaces the current subpoints, so ask first when there are any to lose.
    if (existing.total > 0) setConfirmingRegenerate(true);
    else onGenerateSubtopics();
  };

  return (
    <Card
      id={nodeDomId(point.id)}
      className={cn(
        "scroll-mt-40 overflow-hidden transition-colors",
        point.done && "border-primary/50 bg-primary/10",
        highlightId === point.id && "ring-2 ring-primary ring-offset-2 ring-offset-background",
      )}
    >
      <CardContent className="p-0">
        <div className="flex items-center gap-1 px-2 py-1.5 sm:gap-2 sm:px-3 sm:py-2.5">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="size-11 max-md:order-last md:size-7"
            aria-label={expanded ? "Collapse main point" : "Expand main point"}
            aria-expanded={expanded}
            onClick={onToggleExpand}
          >
            {expanded ? (
              <ChevronDown className="h-4 w-4" />
            ) : (
              <ChevronRight className="h-4 w-4" />
            )}
          </Button>
          <label className="flex size-11 shrink-0 cursor-pointer items-center justify-center md:size-6">
            <Checkbox
              checked={point.done}
              onCheckedChange={() => ops.toggle(path)}
              aria-label={`Mark "${point.title}" done`}
            />
          </label>
          {editing ? (
            <InlineEditForm
              initialValue={point.title}
              onSave={(title) => {
                ops.rename(path, title);
                setEditing(false);
              }}
              onCancel={() => setEditing(false)}
            />
          ) : (
            <button
              type="button"
              className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-expanded={expanded}
              onClick={onToggleExpand}
            >
              <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-primary/10 text-xs font-semibold text-primary">
                {index + 1}
              </span>
              <span
                className={cn(
                  "min-w-0 font-medium md:truncate",
                  "max-md:flex-1 max-md:break-words",
                  point.done && "text-muted-foreground line-through"
                )}
              >
                {point.title}
                {existing.total > 0 && (
                  <span className="block text-xs font-normal text-muted-foreground md:hidden">
                    {existing.done} / {existing.total} done
                  </span>
                )}
              </span>
              {point.subtopics.length > 0 && (
                <span className="hidden shrink-0 text-xs text-muted-foreground md:inline">
                  {point.subtopics.length} sub
                  {point.subtopics.length === 1 ? "" : "s"}
                </span>
              )}
            </button>
          )}
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="hidden md:inline-flex"
            aria-label="Rename main point"
            onClick={() => setEditing((value) => !value)}
          >
            <Pencil className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="hidden md:inline-flex"
            aria-label="Delete main point"
            onClick={confirmDelete}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>

        {expanded && (
          <div className="space-y-3 border-t border-border px-3 py-3 max-md:px-2">
            {point.milestone && (
              <div className="flex items-start gap-2 rounded-lg border border-primary/20 bg-primary/5 p-3 text-sm text-foreground/85">
                <Flag className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <div>
                  <span className="font-semibold">Milestone:</span> {point.milestone}
                </div>
              </div>
            )}

            {point.subtopics.length > 0 && (
              <ul className="space-y-0.5">
                {point.subtopics.map((subtopic) => (
                  <SubtopicItem
                    key={subtopic.id}
                    subtopic={subtopic}
                    path={[point.id, subtopic.id]}
                    ops={ops}
                    highlightId={highlightId}
                    disabled={generating}
                  />
                ))}
              </ul>
            )}

            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-11 sm:h-11 md:h-7"
                disabled={generateBlocked || generating}
                onClick={handleGenerateClick}
              >
                {generating ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Generating…
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3.5 w-3.5" />
                    {point.subtopics.length > 0 ? "Regenerate subpoints" : "Generate subpoints"}
                  </>
                )}
              </Button>
              {generating && (
                <span role="status" className="sr-only">
                  Generating subpoints
                </span>
              )}
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="size-11 px-0 md:hidden"
                onClick={() => setEditing(true)}
              >
                <Pencil className="h-3.5 w-3.5" />
                <span className="sr-only">Rename</span>
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="size-11 px-0 text-destructive md:hidden"
                onClick={confirmDelete}
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span className="sr-only">Delete</span>
              </Button>
            </div>

            <p className="text-xs text-muted-foreground">
              Generating sends this roadmap&apos;s subject, levels, and point titles to an AI model.
            </p>

            <AddPointForm
              placeholder="Add a subpoint manually…"
              submitLabel="Add subpoint"
              onSubmit={(title) => ops.add(path, title)}
            />
          </div>
        )}
      </CardContent>

      <ConfirmDeleteDialog
        open={confirmingDelete}
        onOpenChange={setConfirmingDelete}
        title={point.title}
        onConfirm={() => ops.remove(path)}
      />

      <AlertDialog open={confirmingRegenerate} onOpenChange={setConfirmingRegenerate}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Replace the subpoints under &ldquo;{point.title}&rdquo;?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes the {existing.total} existing subpoint{existing.total === 1 ? "" : "s"}
              {existing.done > 0 && `, including ${existing.done} marked done,`} and any you added by
              hand, then generates new ones. It cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep them</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={() => {
                setConfirmingRegenerate(false);
                onGenerateSubtopics();
              }}
            >
              Replace
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
