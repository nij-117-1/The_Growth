// src/features/learning/roadmap/components/mindmap/RoadmapMindMap.tsx
/**
 * Mind-map view of a roadmap, built with React Flow. Same data and same operations as the list
 * view. Depth is the user's choice: the panel adds one level at a time.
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
import type { RoadmapMainPoint } from "../../types";
import { findAtPath, titlesAlongPath, type NodeOps } from "../../lib/tree";
import { buildMindMap } from "./layout";
import { MindMapContext } from "./mindmap-context";
import { RootNode, TopicNode } from "./TopicNode";
import { NodePanel } from "./NodePanel";

const nodeTypes = { topic: TopicNode, root: RootNode };

interface RoadmapMindMapProps {
  subject: string;
  mainTopics: RoadmapMainPoint[];
  ops: NodeOps;
  /** Path key ("a/b/c") of the node whose expansion is running, or null. */
  generatingKey: string | null;
  disabled: boolean;
  onGenerate: (path: string[], count: number, focus: string) => void;
}

export function RoadmapMindMap(props: RoadmapMindMapProps) {
  return (
    <ReactFlowProvider>
      <MindMapCanvas {...props} />
    </ReactFlowProvider>
  );
}

function MindMapCanvas({ subject, mainTopics, ops, generatingKey, disabled, onGenerate }: RoadmapMindMapProps) {
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set());
  const [selectedPath, setSelectedPath] = useState<string[] | null>(null);
  const { fitView } = useReactFlow();

  const selectedKey = selectedPath ? selectedPath.join("/") : null;
  const selectedNode = selectedPath ? findAtPath(mainTopics, selectedPath) : null;

  const { nodes, edges } = useMemo(
    () => buildMindMap(subject, mainTopics, collapsed, selectedKey),
    [subject, mainTopics, collapsed, selectedKey],
  );

  // Refit when the set of visible nodes changes (a point is added, expanded, collapsed, or removed).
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

  const actions = useMemo(
    () => ({ onOpen: (path: string[]) => setSelectedPath(path), onToggleCollapse: toggleCollapse }),
    [toggleCollapse],
  );

  const breadcrumb = selectedPath ? titlesAlongPath(mainTopics, selectedPath) : [];

  return (
    <div className="space-y-2">
      <p className="text-xs text-muted-foreground">
        Select a point to rename it, mark it done, add subpoints, or delete it. The number on a point shows how many it has.
        Use the arrow to hide or show its branch.
      </p>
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
            aria-label={`Mind map of ${subject}`}
          >
            <Background gap={20} size={1} />
            <Controls showInteractive={false} />
          </ReactFlow>
        </MindMapContext.Provider>
      </div>

      <NodePanel
        key={selectedKey ?? "none"}
        node={selectedNode}
        path={selectedPath ?? []}
        breadcrumb={breadcrumb}
        ops={ops}
        generating={generatingKey !== null && generatingKey === selectedKey}
        disabled={disabled || (generatingKey !== null && generatingKey !== selectedKey)}
        onGenerate={onGenerate}
        onClose={() => setSelectedPath(null)}
      />
    </div>
  );
}
