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

/** Operations the views call. Each one shows the change at once and sends only that node's change (see actions/node-ops.ts). */
export interface NodeOps {
  toggle: (path: NodePath) => void;
  rename: (path: NodePath, title: string) => void;
  remove: (path: NodePath) => void;
  /** Adds a child under the node at parentPath. */
  add: (parentPath: NodePath, title: string) => void;
}

/** Gives every node a `subtopics` array, at any depth. For records saved before subpoints could nest. */
export function fillMissingChildren<T extends TreeNode>(nodes: T[]): T[] {
  return nodes.map((node) => ({ ...node, subtopics: fillMissingChildren(node.subtopics ?? []) }));
}

/** DOM id of a row in the list view. Used to scroll to and highlight a point. */
export function nodeDomId(id: string): string {
  return `roadmap-node-${id}`;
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

/**
 * Sets done on a point and on every subpoint under it, at any depth. Checking a point checks its whole
 * branch, and unchecking clears it, so the branch never shows a finished point above unfinished ones.
 */
export function markBranchDone<T extends { done: boolean; subtopics: RoadmapSubtopic[] }>(node: T, done: boolean): T {
  const mark = (child: RoadmapSubtopic): RoadmapSubtopic => ({ ...child, done, subtopics: child.subtopics.map(mark) });
  return { ...node, done, subtopics: node.subtopics.map(mark) };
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

/** A removed node and where it sat, so it can be put back in the same place. */
export interface DetachedNode<T extends TreeNode> {
  node: T;
  parentPath: NodePath;
  index: number;
}

/** Removes the node at path and reports its parent and position. Null when the path does not exist. */
export function detachAtPath<T extends TreeNode>(
  nodes: T[],
  path: NodePath,
): { nodes: T[]; detached: DetachedNode<T> } | null {
  const node = findAtPath(nodes, path);
  if (!node) return null;
  const parentPath = path.slice(0, -1);
  const siblings = parentPath.length === 0 ? nodes : (findAtPath(nodes, parentPath)?.subtopics ?? []);
  const index = siblings.findIndex((sibling) => sibling.id === node.id);
  return {
    nodes: removeAtPath(nodes, path),
    detached: { node, parentPath, index: index === -1 ? siblings.length : index },
  };
}

/**
 * Puts a detached node back under parentPath at index (clamped). Null when the parent no longer
 * exists, so the caller can skip the restore instead of guessing.
 */
export function insertAtPath<T extends TreeNode>(nodes: T[], detached: DetachedNode<T>): T[] | null {
  const insert = (list: T[]): T[] => {
    const copy = [...list];
    copy.splice(Math.min(Math.max(detached.index, 0), copy.length), 0, detached.node);
    return copy;
  };
  if (detached.parentPath.length === 0) return insert(nodes);
  const parent = findAtPath(nodes, detached.parentPath);
  if (!parent) return null;
  return mapAtPath(nodes, detached.parentPath, (target) => ({
    ...target,
    subtopics: insert(target.subtopics as T[]) as T["subtopics"],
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
