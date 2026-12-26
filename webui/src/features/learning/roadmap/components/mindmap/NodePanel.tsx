// src/features/learning/roadmap/components/mindmap/NodePanel.tsx
/**
 * Side panel for one selected node. This is where the user decides how deep to go: it asks for
 * a number of sub-points and an optional focus, adds one level, and leaves deeper levels to the
 * user, who expands a new point when they want it.
 */
"use client";

import { useState } from "react";
import { Loader2, Pencil, Sparkles, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { VoiceInput } from "@/features/voice";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import type { RoadmapMainPoint, RoadmapSubtopic } from "../../types";
import type { NodeOps } from "../../lib/tree";
import { AddPointForm } from "../AddPointForm";
import { InlineEditForm } from "../InlineEditForm";
import { ConfirmDeleteDialog } from "../ConfirmDeleteDialog";

export const MIN_CHILDREN = 1;
export const MAX_CHILDREN = 8;
export const DEFAULT_CHILDREN = 5;

interface NodePanelProps {
  node: RoadmapSubtopic | RoadmapMainPoint | null;
  path: string[];
  /** Titles from the top of the roadmap down to this node. */
  breadcrumb: string[];
  ops: NodeOps;
  generating: boolean;
  disabled: boolean;
  /** Last generation error. Shown here, next to the controls, because the page message sits behind this sheet. */
  error?: string | null;
  /** The roadmap's skill and master subject, shown so the user knows what the points are generated for. */
  context?: { skill: string; masterSubject: string | null };
  /** `count` is null for "best fit": the model chooses how many points the node needs. */
  onGenerate: (path: string[], count: number | null, focus: string) => void;
  onClose: () => void;
  /** Phones use a bottom sheet. */
  side?: "right" | "bottom";
}

export function NodePanel({ node, path, breadcrumb, ops, generating, disabled, error, context, onGenerate, onClose, side = "right" }: NodePanelProps) {
  const [editing, setEditing] = useState(false);
  const [count, setCount] = useState(DEFAULT_CHILDREN);
  const [bestFit, setBestFit] = useState(false);
  const [focus, setFocus] = useState("");
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const open = node !== null;
  const childCount = node?.subtopics.length ?? 0;
  const countValid = bestFit || (Number.isInteger(count) && count >= MIN_CHILDREN && count <= MAX_CHILDREN);

  return (
    <Sheet open={open} onOpenChange={(value) => !value && onClose()}>
      <SheetContent
        side={side}
        showCloseButton={side === "right"}
        className={
          side === "right"
            ? "w-full overflow-y-auto sm:max-w-md"
            : "max-h-[85dvh] overflow-y-auto overscroll-contain rounded-t-xl pb-[env(safe-area-inset-bottom)]"
        }
      >
        {node && (
          <>
            <SheetHeader>
              <SheetTitle className={side === "right" ? "pr-8 text-left" : "break-words pr-12 text-left"}>{node.title}</SheetTitle>
              <SheetDescription className="text-left">
                {breadcrumb.length > 1 ? breadcrumb.join(" › ") : "Main point"}
              </SheetDescription>
            </SheetHeader>
            {side === "bottom" && (
              <SheetClose asChild>
                <Button type="button" variant="ghost" size="icon-sm" className="absolute right-2 top-2 size-11" aria-label="Close">
                  <X className="h-5 w-5" aria-hidden />
                </Button>
              </SheetClose>
            )}

            <div className="space-y-6 px-4 pb-6">
              <section className="space-y-3">
                {editing ? (
                  <InlineEditForm
                    initialValue={node.title}
                    disabled={disabled}
                    onSave={(title) => {
                      ops.rename(path, title);
                      setEditing(false);
                    }}
                    onCancel={() => setEditing(false)}
                  />
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-11 sm:h-11 w-full justify-start gap-2 md:h-8"
                    disabled={disabled}
                    onClick={() => setEditing(true)}
                  >
                    <Pencil className="h-3.5 w-3.5" /> Rename
                  </Button>
                )}
                <label className="flex min-h-11 items-center gap-3 text-sm">
                  <Checkbox
                    checked={node.done}
                    disabled={disabled}
                    onCheckedChange={() => ops.toggle(path)}
                    aria-label="Mark done"
                  />
                  Done
                </label>
              </section>

              <section className="space-y-3 rounded-lg border border-border p-3">
                <div>
                  <h3 className="text-sm font-semibold">
                    {childCount > 0 ? "Add more subpoints" : "Generate subpoints"}
                  </h3>
                  {context && (
                    <p className="text-xs text-muted-foreground" data-testid="node-context">
                      Skill: <span className="font-medium text-foreground">{context.skill}</span>
                      {context.masterSubject && (
                        <>
                          {" · "}Master subject: <span className="font-medium text-foreground">{context.masterSubject}</span>
                        </>
                      )}
                    </p>
                  )}
                  <p className="text-xs text-muted-foreground">
                    {childCount > 0
                      ? `This point has ${childCount} already. New points skip them. Add a focus to steer toward a different angle.`
                      : "Adds one level under this point. To go deeper, select a new point and generate again."}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Generating sends the roadmap subject, levels, persona, and existing point titles to an AI model.
                  </p>
                </div>
                <div className="grid grid-cols-[auto_1fr] items-center gap-3">
                  <Label htmlFor="node-count" className={cn("text-sm", bestFit && "text-muted-foreground")}>
                    How many
                  </Label>
                  <Input
                    id="node-count"
                    type="number"
                    inputMode="numeric"
                    min={MIN_CHILDREN}
                    max={MAX_CHILDREN}
                    value={bestFit ? "" : count}
                    placeholder={bestFit ? "AI picks" : undefined}
                    onChange={(event) => setCount(Number(event.target.value))}
                    aria-invalid={!bestFit && !countValid}
                    aria-describedby={countValid ? undefined : "node-count-hint"}
                    className="h-11 sm:h-11 w-24 md:h-8"
                    disabled={generating || bestFit}
                  />
                  <span aria-hidden />
                  <label className="flex min-h-11 items-center gap-2 text-sm md:min-h-8">
                    <Checkbox
                      checked={bestFit}
                      disabled={generating}
                      onCheckedChange={(value) => setBestFit(value === true)}
                      aria-label="Best fit: let the AI choose how many"
                    />
                    Best fit (AI chooses how many)
                  </label>
                  <Label htmlFor="node-focus" className="text-sm">
                    Focus
                  </Label>
                  <VoiceInput
                    id="node-focus"
                    value={focus}
                    onChange={(event) => setFocus(event.target.value)}
                    placeholder="Optional, e.g. practical exercises"
                    maxLength={300}
                    className="h-11 sm:h-11 md:h-8"
                    disabled={generating}
                  />
                </div>
                <Button
                  type="button"
                  className="h-11 sm:h-11 w-full gap-2 md:h-9"
                  disabled={disabled || generating || !countValid}
                  onClick={() => onGenerate(path, bestFit ? null : count, focus.trim())}
                >
                  {generating ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" /> Generating…
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      {childCount > 0 ? "Add more subpoints" : "Generate subpoints"}
                    </>
                  )}
                </Button>
                {generating && (
                  <span role="status" className="sr-only">
                    Generating subpoints
                  </span>
                )}
                {!countValid && (
                  <p id="node-count-hint" className="text-xs text-destructive">
                    Choose between {MIN_CHILDREN} and {MAX_CHILDREN}.
                  </p>
                )}
                {error && (
                  <p role="alert" className="text-sm text-destructive">
                    {error}
                  </p>
                )}
              </section>

              <section className="space-y-2">
                <h3 className="text-sm font-semibold">Add a subpoint by hand</h3>
                <AddPointForm
                  placeholder="Subpoint title…"
                  submitLabel="Add"
                  disabled={disabled || generating}
                  onSubmit={(title) => ops.add(path, title)}
                />
              </section>

              <section>
                <Button
                  type="button"
                  variant="ghost"
                  className="h-11 sm:h-11 w-full gap-2 text-destructive hover:text-destructive md:h-9"
                  disabled={disabled || generating}
                  onClick={() => setConfirmingDelete(true)}
                >
                  <Trash2 className="h-4 w-4" /> Delete this point
                </Button>
              </section>
            </div>

            <ConfirmDeleteDialog
              open={confirmingDelete}
              onOpenChange={setConfirmingDelete}
              title={node.title}
              scope="and everything under it"
              onConfirm={() => {
                ops.remove(path);
                onClose();
              }}
            />
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
