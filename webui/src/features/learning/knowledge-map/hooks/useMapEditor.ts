/**
 * The data side of the map editor: the save queue, every edit, and the AI calls. Screen state for each
 * point lives here, so typed text, suggestions, and chats survive switching between points.
 */
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { askNodeAction, clearNodeChatsAction, getNodeChatAction, suggestBranchesAction, synthesiseBranchAction } from "../actions/assist";
import { expandKnowledgeNodeAction } from "../actions/expand";
import { importBranchAction } from "../actions/import";
import { saveMapAction } from "../actions/maps";
import type { Confirmation } from "../components/ConfirmDialog";
import { EMPTY_UI, type NodeBusy, type NodeController, type NodeUi } from "../components/node/controller";
import { MapSync, type MapChange, type MapSyncView } from "../lib/map-sync";
import { addChildren, allNodes, countNodes, findNode, mergeNodes, moveNode, pruneSuggestions, removeNode, updateNode } from "../lib/node-ops";
import { MAX_MAP_NODES, SUBJECT_MAX, TITLE_MAX, type KnowledgeMap, type KnowledgeNode } from "../types";

/** How long a delete, move, merge, or prune can be undone before it is saved. */
const UNDO_MS = 8000;

const OFFLINE = "Could not reach the server. Try again.";

function removedIds(before: KnowledgeMap, after: KnowledgeMap): string[] {
  const kept = new Set(allNodes(after.root).map((node) => node.id));
  return allNodes(before.root).map((node) => node.id).filter((id) => !kept.has(id));
}

export function useMapEditor(initialMap: KnowledgeMap, screen: { select: (id: string | null) => void; focus: (id: string | null) => void }) {
  const router = useRouter();
  const [view, setView] = useState<MapSyncView>(() => ({ map: initialMap, pending: 0, saving: false, conflict: null, failed: null }));
  const [sync] = useState(
    () =>
      new MapSync(initialMap, {
        save: saveMapAction,
        onView: setView,
        onSaved: (before, after) => {
          // A removed point's chat goes only once the removal is saved, so undo keeps it.
          const gone = removedIds(before, after);
          if (gone.length) void clearNodeChatsAction(after.id, gone).catch(() => {});
          // A subject change also changes the document title, which comes from the server page.
          if (before.subject !== after.subject) router.refresh();
        },
      }),
  );
  const [states, setStates] = useState<Record<string, NodeUi>>({});
  const [confirmation, confirm] = useState<Confirmation | null>(null);

  // Sends any unsaved edits if the learner leaves the page.
  useEffect(() => () => sync.flushNow(), [sync]);

  const { map, conflict } = view;
  const root = map.root;
  const growing = Object.values(states).some((state) => state.busy === "grow");
  const locked = conflict !== null || growing;
  const room = Math.max(0, MAX_MAP_NODES - countNodes(root));
  const hasDrafts = Object.values(states).some((state) => state.know.trim() !== "" || state.notesDraft !== null);

  const uiOf = (id: string): NodeUi => states[id] ?? EMPTY_UI;
  const patch = (id: string, change: Partial<NodeUi>) =>
    setStates((current) => ({ ...current, [id]: { ...(current[id] ?? EMPTY_UI), ...change } }));
  const notify = (id: string, slot: keyof NodeUi["notice"], tone: "info" | "error", message: string) =>
    setStates((current) => {
      const state = current[id] ?? EMPTY_UI;
      return { ...current, [id]: { ...state, notice: { ...state.notice, [slot]: { tone, message } } } };
    });

  /** Queues one edit. It shows at once and is saved in the background. */
  const edit = (change: (node: KnowledgeNode) => KnowledgeNode, holdMs = 0, extra?: MapChange): string => {
    const at = new Date().toISOString();
    return sync.enqueue((current) => {
      const next = { ...current, root: change(current.root), updatedAt: at };
      return extra ? extra(next) : next;
    }, holdMs);
  };

  /** Edits are refused while branches are being added, so a stale copy cannot overwrite them. */
  const blocked = (): boolean => {
    if (!locked) return false;
    toast.error(conflict ? "Resolve the change from the other window first." : "Wait for the branches to finish adding.");
    return true;
  };

  const undoable = (message: string, change: (node: KnowledgeNode) => KnowledgeNode) => {
    const id = edit(change, UNDO_MS);
    toast(message, {
      duration: UNDO_MS,
      // Clickable even while the phone sheet (a modal) is open.
      className: "pointer-events-auto",
      action: {
        label: "Undo",
        onClick: () => {
          if (!sync.undo(id)) toast.error("Too late to undo. The change is already saved.");
        },
      },
    });
  };

  const renameSubject = (subject: string) => {
    if (subject === map.subject || blocked()) return;
    if (subject.length > SUBJECT_MAX) return void toast.error(`Keep it under ${SUBJECT_MAX} characters.`);
    // The origin shows the subject as its title, so both change together.
    edit((node) => ({ ...node, title: subject }), 0, (next) => ({ ...next, subject }));
  };

  /** Runs one AI call for a node with its busy state, after pending edits are saved. */
  async function run(id: string, busy: Exclude<NodeBusy, null>, task: () => Promise<void>): Promise<void> {
    if (uiOf(id).busy !== null || conflict) return;
    setStates((current) => {
      const state = current[id] ?? EMPTY_UI;
      return { ...current, [id]: { ...state, busy, notice: { ...state.notice, [busy]: undefined } } };
    });
    try {
      if (sync.snapshot().pending > 0 && !(await sync.whenSaved())) {
        notify(id, busy, "error", "Your earlier changes are not saved yet. Resolve that first.");
        return;
      }
      await task();
    } catch {
      notify(id, busy, "error", OFFLINE);
    } finally {
      patch(id, { busy: null });
    }
  }

  function controller(chain: KnowledgeNode[]): NodeController {
    const node = chain[chain.length - 1];
    const id = node.id;
    const ui = uiOf(id);

    return {
      node,
      chain,
      root,
      ui,
      locked,
      room,
      patch: (change) => patch(id, change),
      select: screen.select,
      focusHere: () => screen.focus(id),

      change: (change) => {
        if (!blocked()) edit((tree) => updateNode(tree, id, change));
      },

      rename: (title) => {
        if (id === root.id) return renameSubject(title);
        if (title.length > TITLE_MAX) return void toast.error(`Keep it under ${TITLE_MAX} characters.`);
        if (!blocked()) edit((tree) => updateNode(tree, id, (current) => ({ ...current, title })));
      },

      add: (children) => {
        if (blocked()) return 0;
        const added = countNodes(addChildren(node, id, children)) - countNodes(node);
        if (added === 0) {
          toast.info("Those points are already there.");
          return 0;
        }
        if (added > room) {
          toast.error(`A map can hold ${MAX_MAP_NODES} points. Only ${room} more fit.`);
          return 0;
        }
        edit((tree) => addChildren(tree, id, children));
        toast.success(`Added ${added} ${added === 1 ? "point" : "points"} under “${node.title}”.`);
        return added;
      },

      remove: () => {
        if (id === root.id || blocked()) return;
        const below = countNodes(node) - 1;
        const run = () => {
          screen.select(chain.at(-2)?.id ?? null);
          undoable(below ? `Deleted “${node.title}” and ${below} under it.` : `Deleted “${node.title}”.`, (tree) => removeNode(tree, id));
        };
        if (!below) return run();
        confirm({
          title: `Delete “${node.title}”?`,
          description: `This also deletes the ${below} ${below === 1 ? "point" : "points"} under it, with their notes and chats.`,
          action: "Delete branch",
          run,
        });
      },

      move: (targetId) => {
        if (blocked()) return;
        undoable(`Moved “${node.title}” under “${findNode(root, targetId)?.title ?? "that point"}”.`, (tree) => moveNode(tree, id, targetId));
      },

      merge: (intoId) => {
        if (blocked()) return;
        if (mergeNodes(root, id, intoId) === root) return void toast.error("The two points' notes are too long to merge. Shorten one first.");
        screen.select(intoId);
        undoable(`Merged “${node.title}” into “${findNode(root, intoId)?.title ?? "that point"}”.`, (tree) => mergeNodes(tree, id, intoId));
      },

      prune: () => {
        if (!blocked()) undoable("Removed the untouched suggestions.", (tree) => pruneSuggestions(tree, id));
      },

      grow: () =>
        run(id, "grow", async () => {
          const path = chain.map((item) => item.id);
          const result = await expandKnowledgeNodeAction(map.id, path, ui.know.trim(), sync.snapshot().map.version);
          if (!result.ok) {
            if (result.reason === "conflict") {
              sync.adopt(result.latest);
              notify(id, "grow", "error", "The map changed in another window, so no branches were added. Try again.");
            } else {
              notify(id, "grow", "error", `${result.error} Your text is still here.`);
            }
            return;
          }
          sync.adopt(result.map);
          if (result.added === 0) {
            notify(id, "grow", "info", result.question || "Your text did not suggest new branches. Add some detail and try again.");
            return;
          }
          patch(id, { know: "" });
          notify(id, "grow", "info", `Added ${result.added} ${result.added === 1 ? "branch" : "branches"}.`);
        }),

      suggest: () =>
        run(id, "suggest", async () => {
          const result = await suggestBranchesAction({ mapId: map.id, nodeId: id, mode: ui.mode, depth: ui.depth, focus: ui.focus });
          if (!result.ok) return notify(id, "suggest", "error", result.error);
          patch(id, { suggestions: result.data });
          if (result.data.length === 0) notify(id, "suggest", "info", "No sound suggestions. Try another type or add a focus.");
        }),

      loadChat: async () => {
        const failed = (message: string) => notify(id, "ask", "error", message);
        setStates((current) => ({ ...current, [id]: { ...(current[id] ?? EMPTY_UI), notice: { ...current[id]?.notice, ask: undefined } } }));
        try {
          let result = await getNodeChatAction(map.id, id);
          // A point added a moment ago may not be saved yet. Save, then ask again.
          if (!result.ok && sync.snapshot().pending > 0 && (await sync.whenSaved())) result = await getNodeChatAction(map.id, id);
          if (result.ok) patch(id, { chat: result.data });
          else failed(result.error);
        } catch {
          failed(OFFLINE);
        }
      },

      ask: (question) =>
        run(id, "ask", async () => {
          const result = await askNodeAction({ mapId: map.id, nodeId: id, question });
          if (!result.ok) return notify(id, "ask", "error", `${result.error} Your question is still here.`);
          // Keep anything typed while waiting.
          setStates((current) => {
            const state = current[id] ?? EMPTY_UI;
            return { ...current, [id]: { ...state, chat: result.data, question: state.question.trim() === question ? "" : state.question } };
          });
        }),

      clearChat: () =>
        confirm({
          title: `Clear the chat about “${node.title}”?`,
          description: "The messages are deleted. Notes and branches you added from them stay.",
          action: "Clear chat",
          run: () => {
            void clearNodeChatsAction(map.id, [id]).then(
              (result) => (result.ok ? patch(id, { chat: [] }) : toast.error(result.error)),
              () => toast.error(OFFLINE),
            );
          },
        }),

      synthesise: () =>
        run(id, "synthesise", async () => {
          const result = await synthesiseBranchAction(map.id, id);
          if (!result.ok) return notify(id, "synthesise", "error", result.error);
          edit((tree) => updateNode(tree, id, (current) => ({ ...current, synthesis: result.data })));
        }),

      importUnder: async (ref) => {
        const result = await importBranchAction(ref);
        if (!result.ok) return result.error;
        // Read the latest tree: it may have changed while the import was loading.
        const latest = sync.snapshot().map.root;
        const extra = countNodes(result.data);
        if (countNodes(latest) + extra > MAX_MAP_NODES) return `That import has ${extra} points. Only ${MAX_MAP_NODES - countNodes(latest)} more fit.`;
        if (!findNode(latest, id)) return "That point no longer exists.";
        edit((tree) => addChildren(tree, id, [result.data]));
        return null;
      },
    };
  }

  return { view, sync, locked, hasDrafts, uiOf, controller, renameSubject, confirmation, confirm };
}
