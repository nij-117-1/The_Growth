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
import { buildMindMap, type MindMapNode } from "../lib/layout";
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
}

export function MindMapCanvas(props: MindMapCanvasProps) {
  return (
    <ReactFlowProvider>
      <Canvas {...props} />
    </ReactFlowProvider>
  );
}

function Canvas({ label, rootTitle, topics, selectedPath, onSelectPath, showDone = false }: MindMapCanvasProps) {
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set());
  const { fitView } = useReactFlow();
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

  const toggleCollapse = useCallback((nodeId: string) => {
    setCollapsed((current) => {
      const next = new Set(current);
      if (next.has(nodeId)) next.delete(nodeId);
      else next.add(nodeId);
      return next;
    });
  }, []);

  const actions = useMemo(() => ({ onOpen: onSelectPath, onToggleCollapse: toggleCollapse }), [onSelectPath, toggleCollapse]);

  return (
    <div className="h-[70vh] min-h-[420px] w-full overflow-hidden rounded-lg border border-border bg-background">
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
