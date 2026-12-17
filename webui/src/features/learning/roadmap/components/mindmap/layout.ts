// src/features/learning/roadmap/components/mindmap/layout.ts
/**
 * Turns the roadmap tree into React Flow nodes and edges, laid out left to right with dagre.
 * Collapsed branches are left out of the graph, so they take no space.
 */
import { Graph, layout } from "@dagrejs/dagre";
import type { Edge, Node } from "@xyflow/react";
import type { RoadmapMainPoint, RoadmapSubtopic } from "../../types";

export const NODE_WIDTH = 240;
export const NODE_HEIGHT = 60;
export const ROOT_ID = "__root__";

export interface TopicNodeData extends Record<string, unknown> {
  title: string;
  done: boolean;
  depth: number;
  childCount: number;
  collapsed: boolean;
  path: string[];
  /** Stable id used by the collapse toggle. */
  nodeId: string;
  selected: boolean;
}

type Child = RoadmapSubtopic | RoadmapMainPoint;

export function buildMindMap(
  subject: string,
  mainTopics: RoadmapMainPoint[],
  collapsed: Set<string>,
  selectedKey: string | null,
): { nodes: Node[]; edges: Edge[] } {
  const graph = new Graph();
  graph.setGraph({ rankdir: "LR", nodesep: 18, ranksep: 72, marginx: 16, marginy: 16 });
  graph.setDefaultEdgeLabel(() => ({}));
  graph.setNode(ROOT_ID, { width: NODE_WIDTH, height: NODE_HEIGHT });

  const nodes: Node[] = [
    {
      id: ROOT_ID,
      type: "root",
      position: { x: 0, y: 0 },
      data: { title: subject },
    },
  ];
  const edges: Edge[] = [];

  const visit = (parentId: string, children: Child[], depth: number, parentPath: string[]) => {
    for (const child of children) {
      const path = [...parentPath, child.id];
      const hasChildren = child.subtopics.length > 0;
      const isCollapsed = collapsed.has(child.id);
      const key = path.join("/");

      graph.setNode(child.id, { width: NODE_WIDTH, height: NODE_HEIGHT });
      graph.setEdge(parentId, child.id);

      const data: TopicNodeData = {
        title: child.title,
        done: child.done,
        depth,
        childCount: child.subtopics.length,
        collapsed: isCollapsed,
        path,
        nodeId: child.id,
        selected: key === selectedKey,
      };
      nodes.push({ id: child.id, type: "topic", position: { x: 0, y: 0 }, data });
      edges.push({ id: `${parentId}->${child.id}`, source: parentId, target: child.id });

      if (hasChildren && !isCollapsed) visit(child.id, child.subtopics, depth + 1, path);
    }
  };

  visit(ROOT_ID, mainTopics, 1, []);
  layout(graph);

  for (const node of nodes) {
    const placed = graph.node(node.id);
    if (!placed) continue;
    node.position = { x: placed.x - NODE_WIDTH / 2, y: placed.y - NODE_HEIGHT / 2 };
  }

  // Edges only where both ends are on screen. A collapsed branch has no visible children.
  const visible = new Set(nodes.map((node) => node.id));
  return { nodes, edges: edges.filter((edge) => visible.has(edge.source) && visible.has(edge.target)) };
}
