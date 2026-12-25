// src/features/mindmap/components/mindmap-context.ts
/**
 * Passes a mind map's actions into its node cards without putting functions in node data.
 */
"use client";

import { createContext } from "react";

export interface MindMapActions {
  /** `additive` is set for Shift, Ctrl or Cmd clicks, which pick several points. */
  onOpen: (path: string[], additive: boolean) => void;
  onToggleCollapse: (nodeId: string) => void;
}

export const MindMapContext = createContext<MindMapActions>({
  onOpen: () => {},
  onToggleCollapse: () => {},
});
