/**
 * The map as a nested list. The main view on phones, and the keyboard and screen-reader friendly
 * alternative to the canvas. Same selection and collapse state as the canvas.
 */
"use client";

import { ChevronDown, ChevronRight, Pin } from "lucide-react";
import { cn } from "@/lib/utils";
import { isTentative } from "../lib/node-ops";
import { KIND_LABEL, type KnowledgeNode } from "../types";

interface OutlineViewProps {
  root: KnowledgeNode;
  selectedId: string | null;
  collapsed: Set<string>;
  onSelect: (id: string) => void;
  onToggle: (id: string) => void;
}

export function OutlineView({ root, ...props }: OutlineViewProps) {
  return (
    <div className="rounded-lg border border-border bg-card p-2">
      <ul aria-label="Map outline">
        <Row node={root} {...props} />
      </ul>
    </div>
  );
}

function Row({ node, selectedId, collapsed, onSelect, onToggle }: Omit<OutlineViewProps, "root"> & { node: KnowledgeNode }) {
  const hasChildren = node.subtopics.length > 0;
  const open = !collapsed.has(node.id);
  const tentative = isTentative(node);

  return (
    <li>
      <div className="flex items-start gap-1">
        {hasChildren ? (
          <button
            type="button"
            onClick={() => onToggle(node.id)}
            aria-expanded={open}
            aria-label={`${open ? "Hide" : "Show"} the branches under ${node.title}`}
            className="flex size-11 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:size-8"
          >
            {open ? <ChevronDown className="size-4" aria-hidden /> : <ChevronRight className="size-4" aria-hidden />}
          </button>
        ) : (
          <span className="size-11 shrink-0 md:size-8" aria-hidden />
        )}
        <button
          type="button"
          onClick={() => onSelect(node.id)}
          aria-current={selectedId === node.id ? "true" : undefined}
          className={cn(
            "flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-md border border-transparent px-2 text-left text-sm max-md:py-1.5 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:min-h-8",
            tentative && "border-dashed border-border",
            selectedId === node.id && "bg-muted font-semibold",
          )}
        >
          {node.pinned && <Pin className="size-3.5 shrink-0 fill-primary text-primary" aria-label="Crux" />}
          <span className="min-w-0 break-words">{node.title}</span>
          {node.kind !== "topic" && <span className="shrink-0 text-xs font-normal text-muted-foreground">{KIND_LABEL[node.kind]}</span>}
          {tentative && <span className="sr-only">, not yet explored</span>}
          {hasChildren && !open && <span className="ml-auto text-xs text-muted-foreground">+{node.subtopics.length}</span>}
        </button>
      </div>
      {hasChildren && open && (
        <ul className="ml-4 border-l border-border pl-1 sm:ml-3 max-md:ml-3 max-md:pl-0">
          {node.subtopics.map((child) => (
            <Row key={child.id} node={child} selectedId={selectedId} collapsed={collapsed} onSelect={onSelect} onToggle={onToggle} />
          ))}
        </ul>
      )}
    </li>
  );
}
