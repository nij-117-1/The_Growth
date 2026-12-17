// src/features/learning/roadmap/components/mindmap/mindmap-context.ts
/**
 * Passes the mind map's actions into its node cards without putting functions in node data.
 */
"use client";

import { createContext } from "react";

export interface MindMapActions {
  onOpen: (path: string[]) => void;
  onToggleCollapse: (nodeId: string) => void;
}

export const MindMapContext = createContext<MindMapActions>({
  onOpen: () => {},
  onToggleCollapse: () => {},
});
