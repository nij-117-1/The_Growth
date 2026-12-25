/** What the panels need from the editor. The editor owns the data, so nothing is lost on switching points. */
import type { ChatMessage, ImportRef, KnowledgeNode, MapGroup, NodeKind, Proposal, SuggestMode, Suggestion } from "../../types";

export type NodeBusy = "grow" | "suggest" | "ask" | "synthesise" | null;

export interface Notice {
  tone: "info" | "error";
  message: string;
}

/** Screen state for a point, or for a selection of points. Kept while the page is open. */
export interface NodeUi {
  know: string;
  notesDraft: string | null;
  question: string;
  focus: string;
  mode: SuggestMode;
  depth: 1 | 2;
  suggestions: Suggestion[] | null;
  /** For a selection: the point new ones go under. */
  target: string | null;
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
  target: null,
  chat: null,
  busy: null,
  notice: {},
};

/** The tutor chat about one point or a selection. */
export interface ThreadController {
  /** The points the chat is about. Proposals can be added under any of them. */
  points: KnowledgeNode[];
  ui: NodeUi;
  locked: boolean;
  room: number;
  patch: (change: Partial<NodeUi>) => void;
  load: () => Promise<void>;
  ask: (question: string) => Promise<void>;
  clear: () => void;
  /** Adds proposed points under one of `points`. */
  addProposals: (parentId: string, proposals: Proposal[]) => void;
}

export interface NodeController {
  node: KnowledgeNode;
  /** Root down to this node. */
  chain: KnowledgeNode[];
  root: KnowledgeNode;
  groups: MapGroup[];
  thread: ThreadController;
  ui: NodeUi;
  patch: (change: Partial<NodeUi>) => void;
  /** Editing is off: a conflict is open, or branches are being added elsewhere. */
  locked: boolean;
  room: number;
  select: (id: string) => void;
  focusHere: () => void;
  change: (change: (node: KnowledgeNode) => KnowledgeNode) => void;
  setKind: (kind: NodeKind) => void;
  setGroup: (groupId: string | undefined) => void;
  rename: (title: string) => void;
  /** Adds children under this node. Returns how many were added. */
  add: (children: KnowledgeNode[]) => number;
  remove: () => void;
  move: (targetId: string) => void;
  merge: (intoId: string) => void;
  prune: () => void;
  grow: () => Promise<void>;
  suggest: () => Promise<void>;
  synthesise: () => Promise<void>;
  importUnder: (ref: ImportRef) => Promise<string | null>;
}
