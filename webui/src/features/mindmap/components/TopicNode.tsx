// src/features/mindmap/components/TopicNode.tsx
/**
 * Mind-map cards. The root shows the map's title and cannot be selected. Each other node shows
 * its title, an optional done mark, and its child count. The count button collapses the branch.
 * Clicking the title opens the node's panel, unless the map sets `onCheck` (roadmaps): then it marks the
 * point done and an options button opens the panel. Actions live in the panel, so the canvas stays readable.
 */
"use client";

import { memo, useContext } from "react";
import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import { Check, CheckCircle2, ChevronDown, ChevronRight, Circle, MoreHorizontal, Pin } from "lucide-react";
import { cn } from "@/lib/utils";
import { NODE_HEIGHT, NODE_WIDTH, type TopicNodeData } from "../lib/layout";
import { MindMapContext } from "./mindmap-context";

type TopicFlowNode = Node<TopicNodeData, "topic">;

export const TopicNode = memo(function TopicNode({ data, selected }: NodeProps<TopicFlowNode>) {
  const { onOpen, onToggleCollapse, onCheck } = useContext(MindMapContext);
  const isSelected = selected || data.selected;
  // Roadmaps: a plain click marks the point done. The options button opens its panel.
  const checkable = Boolean(onCheck && data.showDone);

  return (
    <div
      style={{
        width: NODE_WIDTH,
        minHeight: NODE_HEIGHT,
        ...(data.accent ? { borderLeftColor: data.accent, borderLeftWidth: 5, borderLeftStyle: "solid" as const } : {}),
      }}
      className={cn(
        "flex items-stretch gap-1 rounded-lg border bg-card p-2 text-card-foreground shadow-sm transition-colors",
        data.depth === 1 ? "border-primary/40" : "border-border",
        isSelected && "ring-2 ring-ring",
        // Done points are tinted and outlined, so finished and open points differ at a glance.
        data.showDone && data.done && "border-primary/50 bg-primary/10",
        data.tentative && "border-dashed",
        data.picked && "bg-primary/10 ring-2 ring-primary",
      )}
    >
      <Handle type="target" position={Position.Left} className="!bg-muted-foreground" />
      <button
        type="button"
        // Not "nodrag": the card is dragged by its title. A press without movement is still a click.
        className="flex min-w-0 flex-1 items-start gap-2 text-left"
        onClick={(event) => {
          const additive = event.shiftKey || event.ctrlKey || event.metaKey;
          if (checkable && !additive) onCheck?.(data.path);
          else onOpen(data.path, additive);
        }}
        aria-label={
          checkable
            ? [`Mark ${data.title} ${data.done ? "not done" : "done"}`, data.tag, data.done && "done"].filter(Boolean).join(", ")
            : [`Open ${data.title}`, data.tag, data.pinned && "crux", data.tentative && "not yet explored", data.finished && "done", data.picked && "selected"].filter(Boolean).join(", ")
        }
      >
        {data.showDone &&
          (data.done ? (
            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
          ) : (
            <Circle className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
          ))}
        {data.finished && <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />}
        {data.pinned && <Pin className="mt-0.5 size-3.5 shrink-0 fill-primary text-primary" aria-hidden />}
        <span className="min-w-0">
          {data.tag && (
            <span className="block text-[10px] font-semibold uppercase leading-tight text-muted-foreground" style={data.accent ? { color: data.accent } : undefined}>
              {data.tag}
            </span>
          )}
          <span
            className={cn(
              "text-sm leading-snug",
              data.tag ? "line-clamp-1" : "line-clamp-2",
              data.depth === 1 && "font-semibold",
              data.showDone && data.done && "text-muted-foreground line-through",
            )}
          >
            {data.title}
          </span>
        </span>
      </button>
      {checkable && (
        <button
          type="button"
          className="nodrag flex shrink-0 items-center justify-center rounded-md px-1 text-muted-foreground outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
          onClick={() => onOpen(data.path, false)}
          aria-label={`Options for ${data.title}`}
        >
          <MoreHorizontal className="size-4" aria-hidden />
        </button>
      )}
      {data.childCount > 0 && (
        <button
          type="button"
          className="nodrag flex shrink-0 flex-col items-center justify-center rounded-md px-1.5 text-xs text-muted-foreground hover:bg-muted"
          onClick={() => onToggleCollapse(data.nodeId)}
          aria-label={data.collapsed ? `Show ${data.childCount} under ${data.title}` : `Hide the branch under ${data.title}`}
          aria-expanded={!data.collapsed}
        >
          {data.collapsed ? <ChevronRight className="size-4" aria-hidden /> : <ChevronDown className="size-4" aria-hidden />}
          <span className="tabular-nums">{data.childCount}</span>
        </button>
      )}
      <Handle type="source" position={Position.Right} className="!bg-muted-foreground" />
    </div>
  );
});

export function RootNode({ data }: NodeProps<Node<{ title: string }, "root">>) {
  return (
    <div
      style={{ width: NODE_WIDTH, minHeight: NODE_HEIGHT }}
      className="flex items-center rounded-xl border-2 border-primary bg-primary/10 p-3 text-primary shadow-sm"
    >
      <Handle type="source" position={Position.Right} className="!bg-primary" />
      <span className="line-clamp-2 text-sm font-bold">{data.title}</span>
    </div>
  );
}

/** The box behind a group. Only its title bar takes the pointer, so the canvas still pans inside it. */
export function GroupNode({ data }: NodeProps<Node<{ title: string }, "cluster">>) {
  return (
    <div className="pointer-events-none size-full rounded-xl border-2 border-dashed border-primary/40 bg-primary/5">
      <div className="cluster-handle pointer-events-auto cursor-grab truncate rounded-t-xl bg-primary/10 px-3 py-1.5 text-xs font-semibold active:cursor-grabbing">
        {data.title}
      </div>
    </div>
  );
}
