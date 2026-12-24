// src/features/mindmap/lib/layout.ts
/**
 * Turns a tree of nodes into React Flow nodes and edges, laid out left to right with dagre.
 * Collapsed branches are left out of the graph, so they take no space. Client-safe, no React.
 */
import { Graph, layout } from "@dagrejs/dagre";
import type { Edge, Node } from "@xyflow/react";

export const NODE_WIDTH = 240;
export const NODE_HEIGHT = 60;
export const ROOT_ID = "__root__";

/** Anything with an id, a title, and children. Roadmap points and knowledge-map nodes both fit. */
export interface MindMapNode {
  id: string;
  title: string;
  done?: boolean;
  /** A marked point (knowledge maps: a crux). */
  pinned?: boolean;
  /** Drawn with a dashed border: not yet the learner's own. */
  tentative?: boolean;
  /** A short label above the title, for example "Prerequisite". */
  tag?: string;
  subtopics: MindMapNode[];
}

export interface TopicNodeData extends Record<string, unknown> {
  title: string;
  done: boolean;
  showDone: boolean;
  depth: number;
  childCount: number;
  collapsed: boolean;
  path: string[];
  nodeId: string;
  selected: boolean;
  pinned: boolean;
  tentative: boolean;
  tag?: string;
}

export interface MindMapLayoutInput {
  /** Title of the root box. Null means no root box: the top-level nodes are the map's starting points. */
  rootTitle: string | null;
  topics: MindMapNode[];
  collapsed: Set<string>;
  selectedKey: string | null;
  /** Roadmaps show a done check. Knowledge maps do not. */
  showDone: boolean;
}

export function buildMindMap({ rootTitle, topics, collapsed, selectedKey, showDone }: MindMapLayoutInput): {
  nodes: Node[];
  edges: Edge[];
} {
  const graph = new Graph();
  graph.setGraph({ rankdir: "LR", nodesep: 18, ranksep: 72, marginx: 16, marginy: 16 });
  graph.setDefaultEdgeLabel(() => ({}));
  graph.setNode(ROOT_ID, { width: NODE_WIDTH, height: NODE_HEIGHT });

  const nodes: Node[] = [];
  const edges: Edge[] = [];
  if (rootTitle !== null) nodes.push({ id: ROOT_ID, type: "root", position: { x: 0, y: 0 }, data: { title: rootTitle } });

  const visit = (parentId: string, children: MindMapNode[], depth: number, parentPath: string[]) => {
    for (const child of children) {
      const path = [...parentPath, child.id];
      const isCollapsed = collapsed.has(child.id);

      graph.setNode(child.id, { width: NODE_WIDTH, height: NODE_HEIGHT });
      graph.setEdge(parentId, child.id);

      const data: TopicNodeData = {
        title: child.title,
        done: Boolean(child.done),
        showDone,
        depth,
        childCount: child.subtopics.length,
        collapsed: isCollapsed,
        path,
        nodeId: child.id,
        selected: path.join("/") === selectedKey,
        pinned: Boolean(child.pinned),
        tentative: Boolean(child.tentative),
        tag: child.tag,
      };
      nodes.push({ id: child.id, type: "topic", position: { x: 0, y: 0 }, data });
      // Without a root box, the top-level nodes have no edge into the hidden placeholder.
      if (parentId !== ROOT_ID || rootTitle !== null) {
        edges.push({ id: `${parentId}->${child.id}`, source: parentId, target: child.id });
      }

      if (child.subtopics.length > 0 && !isCollapsed) visit(child.id, child.subtopics, depth + 1, path);
    }
  };

  visit(ROOT_ID, topics, 1, []);
  layout(graph);

  for (const node of nodes) {
    const placed = graph.node(node.id);
    if (!placed) continue;
    node.position = { x: placed.x - NODE_WIDTH / 2, y: placed.y - NODE_HEIGHT / 2 };
  }

  return { nodes, edges };
}
