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
  type NodeChangeset,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { cn } from "@/lib/utils";
import { buildMindMap, NODE_HEIGHT, NODE_WIDTH, type MindMapGroup, type MindMapNode, type TopicNodeData } from "../lib/layout";
import { MindMapContext } from "./mindmap-context";
import { GroupNode, RootNode, TopicNode } from "./TopicNode";

const nodeTypes = { topic: TopicNode, root: RootNode, cluster: GroupNode };

const GROUP_PAD = 16;
const GROUP_HEADER = 30;

interface Drag {
  /** The layout the drag started from. A drag left over from an older one is ignored. */
  base: Node[];
  ids: Set<string>;
  dx: number;
  dy: number;
}

/** The visible points that travel with these: the points themselves and everything under them. */
function branchIds(nodes: Node[], ids: readonly string[]): Set<string> {
  const wanted = new Set(ids);
  return new Set(nodes.filter((node) => (node.data as TopicNodeData).path?.some((id) => wanted.has(id))).map((node) => node.id));
}

function groupNodes(nodes: Node[], groups: readonly MindMapGroup[]): Node[] {
  return groups.flatMap((group) => {
    const members = nodes.filter((node) => group.memberIds.includes(node.id));
    if (members.length === 0) return [];
    const left = Math.min(...members.map((node) => node.position.x)) - GROUP_PAD;
    const top = Math.min(...members.map((node) => node.position.y)) - GROUP_PAD - GROUP_HEADER;
    const width = Math.max(...members.map((node) => node.position.x)) + NODE_WIDTH + GROUP_PAD - left;
    const height = Math.max(...members.map((node) => node.position.y)) + NODE_HEIGHT + GROUP_PAD - top;
    return [
      {
        id: `group:${group.id}`,
        type: "cluster",
        position: { x: left, y: top },
        data: { title: group.title },
        width,
        height,
        measured: { width, height },
        zIndex: -1,
        selectable: false,
        dragHandle: ".cluster-handle",
        style: { pointerEvents: "none" as const },
      },
    ];
  });
}

export interface MindMapCanvasProps {
  label: string;
  /** Null hides the root box, so the topics are the starting points themselves. */
  rootTitle: string | null;
  topics: MindMapNode[];
  selectedPath: string[] | null;
  onSelectPath: (path: string[]) => void;
  /** Roadmaps show done marks. Knowledge maps do not. */
  showDone?: boolean;
  /** A plain click on a card calls this instead of opening it. Pair with showDone. See MindMapActions. */
  onCheck?: (path: string[]) => void;
  /** Pass both to control which branches are collapsed. Otherwise the canvas keeps its own. */
  collapsed?: Set<string>;
  onToggleCollapse?: (nodeId: string) => void;
  /** Pan to the selected node when the selection changes. */
  followSelection?: boolean;
  /** Replaces the default height classes. */
  className?: string;
  /** Pass to let cards be dragged. Called with the dragged points and how far they moved. */
  onMove?: (nodeIds: string[], dx: number, dy: number) => void;
  groups?: MindMapGroup[];
  /** Points ticked for a question or a group. */
  picked?: ReadonlySet<string>;
  /** Called for a Shift, Ctrl or Cmd click, or any click while `picking`. */
  onPick?: (nodeId: string) => void;
  picking?: boolean;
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
  onCheck,
  collapsed: controlled,
  onToggleCollapse,
  followSelection = false,
  className,
  onMove,
  groups,
  picked,
  onPick,
  picking = false,
}: MindMapCanvasProps) {
  const [own, setOwn] = useState<Set<string>>(() => new Set());
  const collapsed = controlled ?? own;
  const { fitView, setCenter, getZoom, getNode } = useReactFlow();
  const selectedKey = selectedPath ? selectedPath.join("/") : null;

  const { nodes, edges } = useMemo(
    () => buildMindMap({ rootTitle, topics, collapsed, selectedKey, showDone, picked }),
    [rootTitle, topics, collapsed, selectedKey, showDone, picked],
  );

  // While a card or group is dragged, its branch follows. Saved positions change only on release.
  const [drag, setDrag] = useState<Drag | null>(null);
  // React Flow will not drag a card until it has been told the card's measured size.
  const [sizes, setSizes] = useState<Map<string, { width: number; height: number }>>(() => new Map());
  const measure = useCallback((changes: NodeChangeset) => {
    const found = changes.toArray().flatMap((change) => (change.type === "dimensions" && change.dimensions ? [[change.id, change.dimensions] as const] : []));
    if (found.length === 0) return;
    setSizes((current) => {
      const changed = found.filter(([id, size]) => current.get(id)?.width !== size.width || current.get(id)?.height !== size.height);
      return changed.length ? new Map([...current, ...changed]) : current;
    });
  }, []);
  const shown = useMemo(() => {
    const moved = drag && drag.base === nodes
      ? nodes.map((node) =>
          drag.ids.has(node.id) ? { ...node, position: { x: node.position.x + drag.dx, y: node.position.y + drag.dy } } : node,
        )
      : nodes;
    const all = groups?.length ? [...groupNodes(moved, groups), ...moved] : moved;
    return all.map((node) => {
      const measured = sizes.get(node.id);
      return measured && node.type !== "cluster" ? { ...node, measured } : node;
    });
  }, [nodes, drag, groups, sizes]);

  /** The points a dragged card or group stands for, and how far it is from where it started. */
  const dragged = useCallback(
    (node: Node) => {
      if (node.type === "cluster") {
        const members = groups?.find((group) => `group:${group.id}` === node.id)?.memberIds ?? [];
        const start = groupNodes(nodes, groups ?? []).find((item) => item.id === node.id)?.position;
        // Only points on screen travel: hidden members stay put.
        const visible = members.filter((id) => nodes.some((item) => item.id === id));
        return start ? { roots: visible, dx: node.position.x - start.x, dy: node.position.y - start.y } : null;
      }
      const start = nodes.find((item) => item.id === node.id)?.position;
      return start ? { roots: [node.id], dx: node.position.x - start.x, dy: node.position.y - start.y } : null;
    },
    [nodes, groups],
  );

  // Refit when the set of visible nodes changes (added, expanded, collapsed, or removed).
  const shapeKey = nodes.map((node) => node.id).join("|");
  useEffect(() => {
    const frame = requestAnimationFrame(() => fitView({ padding: 0.2, duration: 200, maxZoom: 1.2 }));
    return () => cancelAnimationFrame(frame);
  }, [shapeKey, fitView]);

  const selectedId = followSelection ? nodes.find((node) => node.data.selected)?.id : undefined;
  // Runs after the refit above, so a selection made with a shape change ends up in view. It follows
  // the selection only, not its position, so dragging a card does not pan the canvas.
  useEffect(() => {
    if (selectedId === undefined) return;
    const timer = setTimeout(() => {
      const position = getNode(selectedId)?.position;
      if (position) void setCenter(position.x + NODE_WIDTH / 2, position.y + NODE_HEIGHT / 2, { zoom: Math.max(getZoom(), 0.8), duration: 200 });
    }, 250);
    return () => clearTimeout(timer);
  }, [selectedId, shapeKey, setCenter, getZoom, getNode]);

  const toggleCollapse = useCallback((nodeId: string) => {
    if (onToggleCollapse) return onToggleCollapse(nodeId);
    setOwn((current) => {
      const next = new Set(current);
      if (next.has(nodeId)) next.delete(nodeId);
      else next.add(nodeId);
      return next;
    });
  }, [onToggleCollapse]);

  const open = useCallback(
    (path: string[], additive: boolean) => {
      if (onPick && (picking || additive)) onPick(path[path.length - 1]);
      else onSelectPath(path);
    },
    [onPick, picking, onSelectPath],
  );
  const actions = useMemo(
    () => ({ onOpen: open, onToggleCollapse: toggleCollapse, onCheck }),
    [open, toggleCollapse, onCheck],
  );

  return (
    <div onPointerCancel={() => setDrag(null)} className={cn("w-full overflow-hidden rounded-lg border border-border bg-background", className ?? "h-[70vh] min-h-[420px]")}>
      <MindMapContext.Provider value={actions}>
        <ReactFlow<Node, Edge>
          nodes={shown}
          onNodesChange={measure}
          edges={edges}
          nodeTypes={nodeTypes}
          nodesDraggable={Boolean(onMove)}
          // A slightly shaky tap or click still opens the point.
          nodeDragThreshold={8}
          onNodeDrag={(_, node) => {
            const move = dragged(node);
            if (move) setDrag({ base: nodes, ids: branchIds(nodes, move.roots), dx: move.dx, dy: move.dy });
          }}
          onNodeDragStop={(_, node) => {
            const move = dragged(node);
            setDrag(null);
            if (move && Math.abs(move.dx) + Math.abs(move.dy) > 2) onMove?.(move.roots, move.dx, move.dy);
          }}
          // Picking several points is handled above, so React Flow's own box selection is off.
          selectionKeyCode={null}
          multiSelectionKeyCode={null}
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
