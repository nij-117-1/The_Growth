/** What the node panel needs from the editor. The editor owns the data, so nothing is lost on switching points. */
import type { ChatMessage, ImportRef, KnowledgeNode, SuggestMode, Suggestion } from "../../types";

export type NodeBusy = "grow" | "suggest" | "ask" | "synthesise" | null;

export interface Notice {
  tone: "info" | "error";
  message: string;
}

/** Per-node screen state. Kept while the page is open. */
export interface NodeUi {
  know: string;
  notesDraft: string | null;
  question: string;
  focus: string;
  mode: SuggestMode;
  depth: 1 | 2;
  suggestions: Suggestion[] | null;
  chat: ChatMessage[] | null;
  busy: NodeBusy;
  notice: Partial<Record<"grow" | "suggest" | "ask" | "synthesise", Notice>>;
}

export const EMPTY_UI: NodeUi = {
  know: "",
  notesDraft: null,
  question: "",
  focus: "",
  mode: "topic",
  depth: 1,
  suggestions: null,
  chat: null,
  busy: null,
  notice: {},
};

export interface NodeController {
  node: KnowledgeNode;
  /** Root down to this node. */
  chain: KnowledgeNode[];
  root: KnowledgeNode;
  ui: NodeUi;
  patch: (change: Partial<NodeUi>) => void;
  /** Editing is off: a conflict is open, or branches are being added elsewhere. */
  locked: boolean;
  room: number;
  select: (id: string) => void;
  focusHere: () => void;
  change: (change: (node: KnowledgeNode) => KnowledgeNode) => void;
  rename: (title: string) => void;
  /** Adds children under this node. Returns how many were added. */
  add: (children: KnowledgeNode[]) => number;
  remove: () => void;
  move: (targetId: string) => void;
  merge: (intoId: string) => void;
  prune: () => void;
  grow: () => Promise<void>;
  suggest: () => Promise<void>;
  loadChat: () => Promise<void>;
  ask: (question: string) => Promise<void>;
  clearChat: () => void;
  synthesise: () => Promise<void>;
  importUnder: (ref: ImportRef) => Promise<string | null>;
}
