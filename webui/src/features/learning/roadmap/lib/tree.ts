// src/features/learning/roadmap/lib/tree.ts
/**
 * Pure helpers for the roadmap tree. A node is addressed by its path: the ids from the
 * main point down to the node, e.g. ["mainId", "subId", "deeperId"]. Shared by the list
 * view, the mind map, and the client state updates. Client-safe.
 */
import type { RoadmapSubtopic } from "../types";

export interface TreeNode {
  id: string;
  subtopics: TreeNode[];
}

export type NodePath = string[];

/** Operations the views call. Each one persists the whole roadmap. */
export interface NodeOps {
  toggle: (path: NodePath) => void;
  rename: (path: NodePath, title: string) => void;
  remove: (path: NodePath) => void;
  /** Adds a child under the node at parentPath. */
  add: (parentPath: NodePath, title: string) => void;
}

export function newSubtopic(title: string): RoadmapSubtopic {
  return { id: crypto.randomUUID(), title, done: false, subtopics: [] };
}

/** Applies fn to the node at path and returns a new top-level array. Unchanged branches keep their identity. */
export function mapAtPath<T extends TreeNode>(nodes: T[], path: NodePath, fn: (node: T) => T): T[] {
  if (path.length === 0) return nodes;
  const [head, ...rest] = path;
  return nodes.map((node) => {
    if (node.id !== head) return node;
    if (rest.length === 0) return fn(node);
    return { ...node, subtopics: mapAtPath(node.subtopics as T[], rest, fn) as T["subtopics"] };
  });
}

/** Removes the node at path. */
export function removeAtPath<T extends TreeNode>(nodes: T[], path: NodePath): T[] {
  if (path.length === 0) return nodes;
  if (path.length === 1) return nodes.filter((node) => node.id !== path[0]);
  const parentPath = path.slice(0, -1);
  const childId = path[path.length - 1];
  return mapAtPath(nodes, parentPath, (parent) => ({
    ...parent,
    subtopics: parent.subtopics.filter((child) => child.id !== childId),
  }));
}

export function findAtPath<T extends TreeNode>(nodes: T[], path: NodePath): T | null {
  let level: TreeNode[] = nodes;
  let found: TreeNode | null = null;
  for (const id of path) {
    found = level.find((node) => node.id === id) ?? null;
    if (!found) return null;
    level = found.subtopics;
  }
  return (found as T | null) ?? null;
}

/** Every node in the tree, at any depth. */
export function flattenNodes<T extends TreeNode>(nodes: T[]): T[] {
  const out: T[] = [];
  const walk = (list: T[]) => {
    for (const node of list) {
      out.push(node);
      walk(node.subtopics as T[]);
    }
  };
  walk(nodes);
  return out;
}

/** Titles from the top of the tree down to the node at path, in order. */
export function titlesAlongPath<T extends TreeNode & { title: string }>(nodes: T[], path: NodePath): string[] {
  const titles: string[] = [];
  let level: TreeNode[] = nodes;
  for (const id of path) {
    const node = level.find((n) => n.id === id) as (T | undefined);
    if (!node) break;
    titles.push(node.title);
    level = node.subtopics;
  }
  return titles;
}
