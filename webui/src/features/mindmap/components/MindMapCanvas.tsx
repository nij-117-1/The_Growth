// src/features/mindmap/components/MindMapCanvas.tsx
/**
 * Shared React Flow canvas for a tree of nodes. The owner keeps the data and the selection, and
 * renders its own side panel. Collapse state lives here because it only affects the view.
 */
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Background,
  Controls,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type Edge,
  type Node,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { cn } from "@/lib/utils";
import { buildMindMap, NODE_HEIGHT, NODE_WIDTH, type MindMapNode } from "../lib/layout";
import { MindMapContext } from "./mindmap-context";
import { RootNode, TopicNode } from "./TopicNode";

const nodeTypes = { topic: TopicNode, root: RootNode };

export interface MindMapCanvasProps {
  label: string;
  /** Null hides the root box, so the topics are the starting points themselves. */
  rootTitle: string | null;
  topics: MindMapNode[];
  selectedPath: string[] | null;
  onSelectPath: (path: string[]) => void;
  /** Roadmaps show done marks. Knowledge maps do not. */
  showDone?: boolean;
  /** Pass both to control which branches are collapsed. Otherwise the canvas keeps its own. */
  collapsed?: Set<string>;
  onToggleCollapse?: (nodeId: string) => void;
  /** Pan to the selected node when the selection changes. */
  followSelection?: boolean;
  /** Replaces the default height classes. */
  className?: string;
}

export function MindMapCanvas(props: MindMapCanvasProps) {
  return (
    <ReactFlowProvider>
      <Canvas {...props} />
    </ReactFlowProvider>
  );
}

function Canvas({
  label,
  rootTitle,
  topics,
  selectedPath,
  onSelectPath,
  showDone = false,
  collapsed: controlled,
  onToggleCollapse,
  followSelection = false,
  className,
}: MindMapCanvasProps) {
  const [own, setOwn] = useState<Set<string>>(() => new Set());
  const collapsed = controlled ?? own;
  const { fitView, setCenter, getZoom } = useReactFlow();
  const selectedKey = selectedPath ? selectedPath.join("/") : null;

  const { nodes, edges } = useMemo(
    () => buildMindMap({ rootTitle, topics, collapsed, selectedKey, showDone }),
    [rootTitle, topics, collapsed, selectedKey, showDone],
  );

  // Refit when the set of visible nodes changes (added, expanded, collapsed, or removed).
  const shapeKey = nodes.map((node) => node.id).join("|");
  useEffect(() => {
    const frame = requestAnimationFrame(() => fitView({ padding: 0.2, duration: 200, maxZoom: 1.2 }));
    return () => cancelAnimationFrame(frame);
  }, [shapeKey, fitView]);

  const selected = followSelection ? nodes.find((node) => node.data.selected) : undefined;
  const selectedId = selected?.id;
  const x = selected?.position.x;
  const y = selected?.position.y;
  // Runs after the refit above, so a selection made with a shape change ends up in view.
  useEffect(() => {
    if (selectedId === undefined || x === undefined || y === undefined) return;
    const timer = setTimeout(
      () => void setCenter(x + NODE_WIDTH / 2, y + NODE_HEIGHT / 2, { zoom: Math.max(getZoom(), 0.8), duration: 200 }),
      250,
    );
    return () => clearTimeout(timer);
  }, [selectedId, x, y, setCenter, getZoom]);

  const toggleCollapse = useCallback((nodeId: string) => {
    if (onToggleCollapse) return onToggleCollapse(nodeId);
    setOwn((current) => {
      const next = new Set(current);
      if (next.has(nodeId)) next.delete(nodeId);
      else next.add(nodeId);
      return next;
    });
  }, [onToggleCollapse]);

  const actions = useMemo(() => ({ onOpen: onSelectPath, onToggleCollapse: toggleCollapse }), [onSelectPath, toggleCollapse]);

  return (
    <div className={cn("w-full overflow-hidden rounded-lg border border-border bg-background", className ?? "h-[70vh] min-h-[420px]")}>
      <MindMapContext.Provider value={actions}>
        <ReactFlow<Node, Edge>
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          nodesDraggable={false}
          nodesConnectable={false}
          // Selectable must stay on: React Flow sets pointer-events: none on nodes that are neither
          // selectable nor draggable, which blocked every click on the cards.
          elementsSelectable
          panOnScroll
          minZoom={0.2}
          maxZoom={1.6}
          aria-label={label}
        >
          <Background gap={20} size={1} />
          <Controls showInteractive={false} />
        </ReactFlow>
      </MindMapContext.Provider>
    </div>
  );
}
