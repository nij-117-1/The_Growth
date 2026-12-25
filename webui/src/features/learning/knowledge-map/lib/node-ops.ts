/**
 * Pure edits and queries on the knowledge-map tree, addressed by node id. Moving and merging change
 * a node's path, so the editor never stores paths. Every edit returns a new tree, or the same one
 * when the edit is not allowed. Client-safe.
 */
import { TITLE_MAX, type KnowledgeNode } from "../types";

export function newNode(title: string, extra: Partial<Omit<KnowledgeNode, "title">> = {}): KnowledgeNode {
  return {
    id: globalThis.crypto.randomUUID(),
    title: title.trim().slice(0, TITLE_MAX) || "Untitled",
    notes: "",
    summary: "",
    synthesis: "",
    kind: "topic",
    origin: "learner",
    pinned: false,
    done: false,
    subtopics: [],
    ...extra,
  };
}

export function countNodes(node: KnowledgeNode): number {
  return node.subtopics.reduce((total, child) => total + countNodes(child), 1);
}

export function allNodes(node: KnowledgeNode): KnowledgeNode[] {
  return [node, ...node.subtopics.flatMap(allNodes)];
}

/** The nodes from `root` down to the node with `id`, both included. Null when it is not in the tree. */
export function chainTo(root: KnowledgeNode, id: string): KnowledgeNode[] | null {
  if (root.id === id) return [root];
  for (const child of root.subtopics) {
    const rest = chainTo(child, id);
    if (rest) return [root, ...rest];
  }
  return null;
}

export function findNode(root: KnowledgeNode, id: string): KnowledgeNode | null {
  return chainTo(root, id)?.at(-1) ?? null;
}

export function updateNode(root: KnowledgeNode, id: string, change: (node: KnowledgeNode) => KnowledgeNode): KnowledgeNode {
  if (root.id === id) return change(root);
  let changed = false;
  const subtopics = root.subtopics.map((child) => {
    const next = updateNode(child, id, change);
    if (next !== child) changed = true;
    return next;
  });
  return changed ? { ...root, subtopics } : root;
}

/** Removes a node and everything under it. The root cannot be removed. */
export function removeNode(root: KnowledgeNode, id: string): KnowledgeNode {
  if (root.id === id || !findNode(root, id)) return root;
  const without = (node: KnowledgeNode): KnowledgeNode => ({
    ...node,
    subtopics: node.subtopics.filter((child) => child.id !== id).map(without),
  });
  return without(root);
}

/** True when `target` may receive the node `id`: it exists and is not that node or one under it. */
export function canReceive(root: KnowledgeNode, id: string, targetId: string): boolean {
  if (root.id === id) return false;
  const node = findNode(root, id);
  return node !== null && findNode(node, targetId) === null && findNode(root, targetId) !== null;
}

/** Re-anchors a node, with its branch, under another node. */
export function moveNode(root: KnowledgeNode, id: string, targetId: string): KnowledgeNode {
  const chain = chainTo(root, id);
  if (!canReceive(root, id, targetId) || !chain || chain.at(-2)?.id === targetId) return root;
  // A drag offset belongs to the old place.
  const node = { ...chain[chain.length - 1], offset: undefined };
  return updateNode(removeNode(root, id), targetId, (target) => ({
    ...target,
    subtopics: [...target.subtopics, node],
  }));
}

function joinText(first: string, second: string, max: number): string {
  return [first, second].filter(Boolean).join("\n\n").slice(0, max);
}

/**
 * Folds one node into another: notes and reference text are joined, branches move over, and the
 * first node goes. Returns the same tree when the two texts would not fit, so nothing is cut off.
 */
export function mergeNodes(root: KnowledgeNode, fromId: string, intoId: string, limits = { notes: 20000, summary: 6000 }): KnowledgeNode {
  if (!canReceive(root, fromId, intoId)) return root;
  const from = findNode(root, fromId) as KnowledgeNode;
  const into = findNode(root, intoId) as KnowledgeNode;
  if (into.notes.length + from.notes.length + 2 > limits.notes) return root;
  if (into.summary.length + from.summary.length + 2 > limits.summary) return root;
  return updateNode(removeNode(root, fromId), intoId, (target) => ({
    ...target,
    notes: joinText(target.notes, from.notes, limits.notes),
    summary: joinText(target.summary, from.summary, limits.summary),
    pinned: target.pinned || from.pinned,
    subtopics: [...target.subtopics, ...from.subtopics.map((child) => ({ ...child, offset: undefined }))],
  }));
}

/** A node the learner has not made their own yet: suggested or imported, with no notes and no pin. */
export function isTentative(node: KnowledgeNode): boolean {
  return node.origin !== "learner" && !node.notes.trim() && !node.pinned;
}

function isUntouched(node: KnowledgeNode): boolean {
  return isTentative(node) && node.subtopics.every(isUntouched);
}

/** Drops every branch under `id` that the learner never touched. Imports are kept; only AI suggestions go. */
export function pruneSuggestions(root: KnowledgeNode, id: string): KnowledgeNode {
  const prune = (node: KnowledgeNode): KnowledgeNode => ({
    ...node,
    subtopics: node.subtopics.filter((child) => !(child.origin === "ai" && isUntouched(child))).map(prune),
  });
  return updateNode(root, id, prune);
}

export function coverage(root: KnowledgeNode): { total: number; yours: number; toExplore: number } {
  const nodes = allNodes(root);
  const toExplore = nodes.filter(isTentative).length;
  return { total: nodes.length, yours: nodes.length - toExplore, toExplore };
}

/** Adds `children` under a node, skipping titles it already has. */
export function addChildren(root: KnowledgeNode, parentId: string, children: KnowledgeNode[]): KnowledgeNode {
  return updateNode(root, parentId, (parent) => {
    const seen = new Set(parent.subtopics.map((child) => child.title.trim().toLowerCase()));
    const fresh = children.filter((child) => {
      const key = child.title.trim().toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    return fresh.length ? { ...parent, subtopics: [...parent.subtopics, ...fresh] } : parent;
  });
}

/** Puts the given points into a group, or takes them out of any group when `groupId` is undefined. */
export function setGroup(root: KnowledgeNode, ids: ReadonlySet<string>, groupId: string | undefined): KnowledgeNode {
  const walk = (node: KnowledgeNode): KnowledgeNode => {
    const subtopics = node.subtopics.map(walk);
    const changed = subtopics.some((child, index) => child !== node.subtopics[index]);
    const next = changed ? { ...node, subtopics } : node;
    return ids.has(node.id) && node.groupId !== groupId ? { ...next, groupId } : next;
  };
  return walk(root);
}

/**
 * Drags points by (dx, dy). A branch moves with its parent, so a listed point under another listed
 * point is not moved a second time.
 */
export function shiftNodes(root: KnowledgeNode, ids: ReadonlySet<string>, dx: number, dy: number): KnowledgeNode {
  const walk = (node: KnowledgeNode): KnowledgeNode => {
    if (ids.has(node.id)) {
      const x = Math.round((node.offset?.x ?? 0) + dx);
      const y = Math.round((node.offset?.y ?? 0) + dy);
      return { ...node, offset: { x, y } };
    }
    const subtopics = node.subtopics.map(walk);
    return subtopics.some((child, index) => child !== node.subtopics[index]) ? { ...node, subtopics } : node;
  };
  return walk(root);
}

/** Drops every manual position, so the map is laid out automatically again. */
export function clearOffsets(root: KnowledgeNode): KnowledgeNode {
  return { ...root, offset: undefined, subtopics: root.subtopics.map(clearOffsets) };
}
