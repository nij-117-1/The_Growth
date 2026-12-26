// src/features/learning/roadmap/components/mindmap/MindMapPhone.tsx
/**
 * The mind map on phones. A wide node canvas is unreadable at 390px, so the default is one branch
 * at a time: a trail back to the root, then the points under the current one. The whole canvas is
 * still available full screen. Selection, data and operations belong to RoadmapMindMap.
 */
"use client";

import { useState } from "react";
import { ChevronRight, Maximize2, MoreHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { MindMapCanvas } from "@/features/mindmap/components/MindMapCanvas";
import { cn } from "@/lib/utils";
import type { RoadmapMainPoint, RoadmapSubtopic } from "../../types";
import { findAtPath, titlesAlongPath, type NodeOps } from "../../lib/tree";

interface MindMapPhoneProps {
  subject: string;
  mainTopics: RoadmapMainPoint[];
  ops: NodeOps;
  /** The branch being looked at. Empty is the root. */
  branch: string[];
  onBranchChange: (path: string[]) => void;
  selectedPath: string[] | null;
  onSelectPath: (path: string[]) => void;
  /** A plain tap on a point with nothing under it marks it done. Its options button opens the panel. */
  onCheck: (path: string[]) => void;
  /** The node panel. It is rendered inside the full-screen map while that is open, so it stacks above it. */
  panel: React.ReactNode;
}

export function MindMapPhone({
  subject,
  mainTopics,
  ops,
  branch,
  onBranchChange,
  selectedPath,
  onSelectPath,
  onCheck,
  panel,
}: MindMapPhoneProps) {
  const [fullMap, setFullMap] = useState(false);
  // In the full map every main point starts closed, so the first view is readable.
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set(mainTopics.map((topic) => topic.id)));

  // A deleted point can leave the trail pointing at nothing, so stop at the last one that exists.
  let depth = branch.length;
  while (depth > 0 && !findAtPath(mainTopics, branch.slice(0, depth))) depth -= 1;
  const path = branch.slice(0, depth);
  const current = depth > 0 ? findAtPath(mainTopics, path) : null;
  const children: RoadmapSubtopic[] = current ? current.subtopics : mainTopics;
  const titles = titlesAlongPath(mainTopics, path);

  const toggleCollapse = (id: string) =>
    setCollapsed((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <div className="space-y-3">
      <Button type="button" variant="outline" className="h-11 sm:h-11 w-full gap-2" onClick={() => setFullMap(true)}>
        <Maximize2 className="h-4 w-4" aria-hidden />
        Open full map
      </Button>

      <nav aria-label="Branch" className="flex flex-wrap items-center gap-x-1 text-sm">
        {[subject, ...titles].map((title, index) => {
          const last = index === titles.length;
          return (
            <span key={index} className="flex min-w-0 max-w-full items-center gap-1">
              {index > 0 && <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />}
              <button
                type="button"
                aria-current={last ? "location" : undefined}
                onClick={() => onBranchChange(path.slice(0, index))}
                className={cn(
                  "min-h-11 min-w-11 max-w-48 truncate rounded px-1 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  last ? "font-semibold" : "text-primary",
                )}
              >
                {title}
              </button>
            </span>
          );
        })}
      </nav>

      {current && (
        <div className="flex items-center gap-2 rounded-lg border-2 border-primary bg-primary/10 py-1 pl-3 pr-1">
          <span className="min-w-0 flex-1 break-words text-sm font-bold text-primary">{current.title}</span>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="size-11"
            aria-label={`Options for ${current.title}`}
            onClick={() => onSelectPath(path)}
          >
            <MoreHorizontal className="h-4 w-4" aria-hidden />
          </Button>
        </div>
      )}

      {children.length === 0 ? (
        <div className="space-y-2 rounded-lg border border-dashed border-border p-4 text-center">
          <p className="text-sm text-muted-foreground">Nothing under this point yet.</p>
          <Button type="button" className="h-11" onClick={() => onSelectPath(path)}>
            Add subpoints
          </Button>
        </div>
      ) : (
        <ul className={cn("space-y-2", current && "ml-2 border-l border-border pl-2")}>
          {children.map((child) => {
            const childPath = [...path, child.id];
            const count = child.subtopics.length;
            const doneCount = child.subtopics.filter((node) => node.done).length;
            return (
              <li
                key={child.id}
                className={cn(
                  "flex items-center rounded-lg border pr-1",
                  child.done ? "border-primary/50 bg-primary/10" : "border-border bg-card",
                )}
              >
                <label className="flex size-11 shrink-0 cursor-pointer items-center justify-center">
                  <Checkbox
                    checked={child.done}
                    onCheckedChange={() => ops.toggle(childPath)}
                    aria-label={`Mark "${child.title}" done`}
                  />
                </label>
                <button
                  type="button"
                  onClick={() => (count > 0 ? onBranchChange(childPath) : onCheck(childPath))}
                  aria-label={count === 0 ? `Mark "${child.title}" ${child.done ? "not done" : "done"}` : undefined}
                  className="flex min-h-12 min-w-0 flex-1 items-center gap-1 rounded py-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="min-w-0 flex-1">
                    <span
                      className={cn(
                        "block break-words text-sm font-medium",
                        child.done && "text-muted-foreground line-through",
                      )}
                    >
                      {child.title}
                    </span>
                    {count > 0 && (
                      <span className="block text-xs text-muted-foreground">
                        {count} inside · {doneCount} done
                      </span>
                    )}
                  </span>
                  {count > 0 && <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />}
                </button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  className="size-11"
                  aria-label={`Options for ${child.title}`}
                  onClick={() => onSelectPath(childPath)}
                >
                  <MoreHorizontal className="h-4 w-4" aria-hidden />
                </Button>
              </li>
            );
          })}
        </ul>
      )}

      <Dialog open={fullMap} onOpenChange={setFullMap}>
        <DialogContent
          showCloseButton={false}
          className="left-0 top-0 flex !animate-none h-dvh max-h-dvh w-full max-w-full translate-x-0 translate-y-0 flex-col gap-2 rounded-none p-2 pt-[calc(0.5rem+env(safe-area-inset-top))] pb-[calc(0.5rem+env(safe-area-inset-bottom))] sm:max-w-full"
        >
          <div className="flex items-center gap-2">
            <DialogTitle className="min-w-0 flex-1 truncate pl-1">{subject}</DialogTitle>
            <DialogClose asChild>
              <Button type="button" variant="ghost" size="icon-sm" className="size-11" aria-label="Close full map">
                <X className="h-5 w-5" aria-hidden />
              </Button>
            </DialogClose>
          </div>
          <DialogDescription className="px-1 text-xs">
            Drag to move and pinch to zoom. Tap a point to mark it done. Use its ⋯ button for options.
          </DialogDescription>
          <div className="min-h-0 flex-1 [&_.react-flow\_\_controls-button]:!size-11">
            <MindMapCanvas
              label={`Mind map of ${subject}`}
              rootTitle={subject}
              topics={mainTopics}
              selectedPath={selectedPath}
              onSelectPath={onSelectPath}
              onCheck={onCheck}
              collapsed={collapsed}
              onToggleCollapse={toggleCollapse}
              showDone
              className="h-full"
            />
          </div>
          {fullMap && panel}
        </DialogContent>
      </Dialog>

      {!fullMap && panel}
    </div>
  );
}
