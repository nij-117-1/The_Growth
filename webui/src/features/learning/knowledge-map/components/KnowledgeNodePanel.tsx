/** Everything about one point: grow it, chat about it, keep notes, and reorganise it. */
"use client";

import { useState } from "react";
import { Pencil, Pin, PinOff, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { InlineEditForm } from "@/features/learning/roadmap/components/InlineEditForm";
import { isTentative } from "../lib/node-ops";
import { KIND_LABEL } from "../types";
import { ActionsTab } from "./node/ActionsTab";
import { AskTab } from "./node/AskTab";
import type { NodeController } from "./node/controller";
import { GrowTab } from "./node/GrowTab";
import { NotesTab } from "./node/NotesTab";

export const PANEL_TABS = [
  { value: "grow", label: "Grow" },
  { value: "ask", label: "Ask" },
  { value: "notes", label: "Notes" },
  { value: "actions", label: "Actions" },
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
        <p className="text-xs text-muted-foreground">
          {[KIND_LABEL[node.kind], node.pinned && "Crux", isTentative(node) && "Not yet explored: add a note to make it yours"].filter(Boolean).join(" · ")}
        </p>
      </header>

      <Tabs value={tab} onValueChange={(value) => onTabChange(value as PanelTab)}>
        <TabsList className="w-full max-sm:h-[3.25rem]">
          {PANEL_TABS.map((item) => (
            <TabsTrigger key={item.value} value={item.value} className="flex-1 max-sm:h-11">
              {item.label}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="grow" className="pt-2">
          <GrowTab c={c} />
        </TabsContent>
        <TabsContent value="ask" className="pt-2">
          <AskTab c={c} />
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
