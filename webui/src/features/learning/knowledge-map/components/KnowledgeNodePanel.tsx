/** Everything about one point: the tutor, the learner's notes, its subpoints, and reorganising it. */
"use client";

import { useState } from "react";
import { CheckCircle2, Circle, Pencil, Pin, PinOff, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { InlineEditForm } from "@/features/learning/roadmap/components/InlineEditForm";
import { isTentative } from "../lib/node-ops";
import { toast } from "sonner";
import { DOABLE_KINDS, NOTES_MAX } from "../types";
import { KindBadge } from "./kinds";
import { NodeMarkdown } from "./NodeMarkdown";
import { ActionsTab } from "./node/ActionsTab";
import { BranchesTab } from "./node/BranchesTab";
import type { NodeController } from "./node/controller";
import { NotesTab } from "./node/NotesTab";
import { TutorChat } from "./node/TutorChat";

export const PANEL_TABS = [
  { value: "ask", label: "Tutor" },
  { value: "branches", label: "Subpoints" },
  { value: "notes", label: "My notes" },
  { value: "actions", label: "Manage" },
] as const;
export type PanelTab = (typeof PANEL_TABS)[number]["value"];

interface KnowledgeNodePanelProps {
  c: NodeController;
  tab: PanelTab;
  onTabChange: (tab: PanelTab) => void;
  /** Left out inside a sheet, which has its own close button. */
  onClose?: () => void;
}

export function KnowledgeNodePanel({ c, tab, onTabChange, onClose }: KnowledgeNodePanelProps) {
  const { node, chain } = c;
  const [renaming, setRenaming] = useState(false);
  const toNotes = (text: string) => {
    const notes = [node.notes, text].filter(Boolean).join("\n\n");
    if (notes.length > NOTES_MAX) return void toast.error("The notes on this point are full.");
    c.change((current) => ({ ...current, notes }));
    toast.success("Added to your notes.");
  };

  return (
    <div className="space-y-3">
      <header className="space-y-1">
        {chain.length > 1 && (
          <nav aria-label="Path to this point" className="flex flex-wrap items-center gap-x-1 pr-8 text-xs text-muted-foreground">
            {chain.slice(0, -1).map((item) => (
              <span key={item.id} className="flex items-center gap-1">
                <button type="button" onClick={() => c.select(item.id)} className="min-h-6 rounded text-left max-md:min-h-11 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  {item.title}
                </button>
                <span aria-hidden>›</span>
              </span>
            ))}
          </nav>
        )}
        {renaming ? (
          <InlineEditForm
            initialValue={node.title}
            disabled={c.locked}
            onSave={(title) => {
              c.rename(title);
              setRenaming(false);
            }}
            onCancel={() => setRenaming(false)}
          />
        ) : (
          <div className="flex items-start gap-1">
            <h2 className="min-w-0 flex-1 break-words pt-2 text-lg font-semibold leading-snug sm:pt-1">{node.title}</h2>
            <Button type="button" variant="ghost" size="icon" className="size-11 md:size-8" aria-label="Rename this point" disabled={c.locked} onClick={() => setRenaming(true)}>
              <Pencil className="size-4" aria-hidden />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-11 md:size-8"
              aria-label="Crux: the rest depends on this"
              title={node.pinned ? "Unmark as crux" : "Mark as crux"}
              aria-pressed={node.pinned}
              disabled={c.locked}
              onClick={() => c.change((current) => ({ ...current, pinned: !current.pinned }))}
            >
              {node.pinned ? <PinOff className="size-4 text-primary" aria-hidden /> : <Pin className="size-4" aria-hidden />}
            </Button>
            {onClose && (
              <Button type="button" variant="ghost" size="icon" className="size-8" aria-label="Close panel" onClick={onClose}>
                <X className="size-4" aria-hidden />
              </Button>
            )}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <KindBadge kind={node.kind} />
          {node.pinned && <span className="text-xs text-muted-foreground">Crux</span>}
          {isTentative(node) && <span className="text-xs text-muted-foreground">Not yet explored: add a note to make it yours</span>}
          {DOABLE_KINDS.includes(node.kind) && (
            <Button type="button" variant={node.done ? "secondary" : "outline"} size="sm" className="h-11 gap-1.5 md:h-7" aria-pressed={node.done} disabled={c.locked} onClick={() => c.change((current) => ({ ...current, done: !current.done }))}>
              {node.done ? <CheckCircle2 className="size-3.5 text-primary" aria-hidden /> : <Circle className="size-3.5" aria-hidden />}
              {node.done ? "Done" : "Mark done"}
            </Button>
          )}
        </div>
        {/* What the point says, such as a task's instructions, without opening a tab. */}
        {node.summary && (
          <details key={node.id} open={node.kind !== "topic"} className="rounded-md border border-dashed border-border px-3 py-2">
            <summary className="min-h-6 max-md:min-h-11 max-md:content-center cursor-pointer text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              About this point ({node.origin === "import" ? "imported" : "AI-generated"})
            </summary>
            <div className="max-h-48 overflow-y-auto">
              <NodeMarkdown content={node.summary} />
            </div>
          </details>
        )}
      </header>

      <Tabs value={tab} onValueChange={(value) => onTabChange(value as PanelTab)}>
        <TabsList className="w-full max-sm:h-[3.25rem]">
          {PANEL_TABS.map((item) => (
            <TabsTrigger key={item.value} value={item.value} className="flex-1 max-sm:h-11">
              {item.label}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="ask" className="pt-2">
          <TutorChat thread={c.thread} onAddToNotes={toNotes} />
        </TabsContent>
        <TabsContent value="branches" className="pt-2">
          <BranchesTab c={c} />
        </TabsContent>
        <TabsContent value="notes" className="pt-2">
          <NotesTab c={c} />
        </TabsContent>
        <TabsContent value="actions" className="pt-2">
          <ActionsTab c={c} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
