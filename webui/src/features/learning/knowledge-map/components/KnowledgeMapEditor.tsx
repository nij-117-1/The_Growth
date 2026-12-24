// src/features/learning/knowledge-map/components/KnowledgeMapEditor.tsx
/**
 * One knowledge map. Each edit shows at once and is saved in the background through MapSync, which
 * sends one save at a time and checks the map version. If the map changed in another tab, nothing is
 * overwritten: the learner can re-apply their edits to the latest map or drop them.
 * The origin is the single starting node. Branches grow from it as the learner adds notes.
 */
"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import Link from "next/link";
import { ArrowLeft, Copy, Sparkles, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { MindMapCanvas } from "@/features/mindmap/components/MindMapCanvas";
import { InlineEditForm } from "@/features/learning/roadmap/components/InlineEditForm";
import { deleteMapAction, saveMapAction } from "../actions/maps";
import { expandKnowledgeNodeAction } from "../actions/expand";
import {
  findAtPath,
  flattenNodes,
  mapAtPath,
  removeAtPath,
  titlesAlongPath,
  type NodeOps,
} from "@/features/learning/roadmap/lib/tree";
import { KnowledgeNodePanel, type NodeFeedback } from "./KnowledgeNodePanel";
import { mapToMarkdown } from "../lib/outline";
import { MapSync, type MapChange, type MapSyncView } from "../lib/map-sync";
import { MAX_MAP_NODES, SUBJECT_MAX, TITLE_MAX, type KnowledgeMap, type KnowledgeNode } from "../types";

/** How long a deleted branch can be undone before the deletion is saved. */
const UNDO_MS = 8000;

interface KnowledgeMapEditorProps {
  initialMap: KnowledgeMap;
}

/** Wraps a tree edit as a map edit. The origin is the only top-level node. */
function treeChange(change: (topics: KnowledgeNode[]) => KnowledgeNode[]): MapChange {
  return (map) => {
    const [root] = change([map.root]);
    return root ? { ...map, root } : map;
  };
}

function branchCount(count: number): string {
  return `${count} ${count === 1 ? "branch" : "branches"}`;
}

export function KnowledgeMapEditor({ initialMap }: KnowledgeMapEditorProps) {
  const router = useRouter();
  const [view, setView] = useState<MapSyncView>(() => ({
    map: initialMap,
    pending: 0,
    saving: false,
    conflict: null,
    failed: null,
  }));
  const [sync] = useState(
    () =>
      new MapSync(initialMap, {
        save: saveMapAction,
        onView: setView,
        // A subject change also changes the document title, which comes from the server page.
        onSaved: (before, after) => {
          if (before.subject !== after.subject) router.refresh();
        },
      }),
  );
  const [selectedPath, setSelectedPath] = useState<string[] | null>(null);
  const [generatingKey, setGeneratingKey] = useState<string | null>(null);
  const [renamingSubject, setRenamingSubject] = useState(false);
  const [isDeleting, startDelete] = useTransition();
  // Kept here, keyed by node id, so closing the panel or picking another point loses nothing typed.
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string | null>>({});
  const [feedback, setFeedback] = useState<Record<string, NodeFeedback | null>>({});

  // Sends any unsaved edits if the learner leaves the page.
  useEffect(() => () => sync.flushNow(), [sync]);

  const { map, pending, saving, conflict, failed } = view;
  const topics = useMemo(() => [map.root], [map.root]);
  const selectedKey = selectedPath ? selectedPath.join("/") : null;
  const selectedNode = selectedPath ? findAtPath(topics, selectedPath) : null;
  const breadcrumb = useMemo(
    () => (selectedPath ? titlesAlongPath(topics, selectedPath) : []),
    [selectedPath, topics],
  );
  const nodeCount = useMemo(() => flattenNodes(topics).length, [topics]);

  const unsaved = pending > 0 || Object.values(drafts).some((draft) => draft.trim() !== "");
  useEffect(() => {
    if (!unsaved) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved]);

  const tooLong = (title: string, max: number): boolean => {
    if (title.length <= max) return false;
    toast.error(`Keep it under ${max} characters.`);
    return true;
  };

  /** Queues one edit. It shows at once and is saved in the background. Returns the edit's id. */
  const edit = (change: MapChange, holdMs = 0): string => {
    const at = new Date().toISOString();
    return sync.enqueue((current) => ({ ...change(current), updatedAt: at }), holdMs);
  };

  /** Edits are blocked while branches are being added, so a stale snapshot cannot overwrite them. */
  const blockedByGeneration = (): boolean => {
    if (generatingKey === null) return false;
    toast.error("Wait for the branches to finish adding, then try again.");
    return true;
  };

  const renameSubject = (subject: string) => {
    setRenamingSubject(false);
    if (subject === map.subject || tooLong(subject, SUBJECT_MAX)) return;
    if (blockedByGeneration()) return;
    // The origin node shows the subject as its title, so both change together.
    edit((current) => ({ ...current, subject, root: { ...current.root, title: subject } }));
  };

  /** Deletes a branch and its subtree. The deletion is held for the undo window before it is saved. */
  const removeNode = (path: string[]) => {
    if (blockedByGeneration()) return;
    const target = findAtPath(topics, path);
    const title = target?.title ?? "This branch";
    const below = target ? flattenNodes(target.subtopics).length : 0;
    const id = edit(treeChange((list) => removeAtPath(list, path)), UNDO_MS);
    toast(below > 0 ? `Deleted "${title}" and ${branchCount(below)} under it.` : `Deleted "${title}".`, {
      duration: UNDO_MS,
      action: {
        label: "Undo",
        onClick: () => {
          if (!sync.undo(id)) toast.error("Too late to undo. The deletion is already saved.");
        },
      },
    });
  };

  const ops: NodeOps = {
    toggle: () => {},
    rename: (path, title) => {
      // The origin's title is the subject, so renaming it renames the map.
      if (path.length === 1) return renameSubject(title);
      if (blockedByGeneration() || tooLong(title, TITLE_MAX)) return;
      edit(treeChange((list) => mapAtPath(list, path, (node) => ({ ...node, title }))));
    },
    remove: (path) => {
      // The origin cannot be removed here. Delete the whole map instead.
      if (path.length <= 1) return;
      removeNode(path);
    },
    add: (parentPath, title) => {
      if (blockedByGeneration() || tooLong(title, TITLE_MAX)) return;
      if (nodeCount >= MAX_MAP_NODES) {
        toast.error(`A map can hold ${MAX_MAP_NODES} nodes. Remove some before adding more.`);
        return;
      }
      edit(
        treeChange((list) =>
          mapAtPath(list, parentPath, (node) => ({
            ...node,
            subtopics: [...node.subtopics, { id: crypto.randomUUID(), title, notes: "", subtopics: [] }],
          })),
        ),
      );
    },
  };

  /** Replaces the learner's notes on one node. */
  const saveNotes = (path: string[], notes: string) => {
    if (blockedByGeneration()) return;
    edit(treeChange((list) => mapAtPath(list, path, (node) => ({ ...node, notes }))));
  };

  /** Asks the model for branches under the node. The outcome is shown on the node's panel. */
  const generate = async (path: string[], text: string): Promise<void> => {
    if (generatingKey !== null || conflict) return;
    const nodeId = path[path.length - 1];
    const title = findAtPath(topics, path)?.title ?? "this point";
    const report = (next: NodeFeedback | null) => setFeedback((current) => ({ ...current, [nodeId]: next }));
    report(null);
    setGeneratingKey(path.join("/"));
    try {
      // Branches are generated against the saved version, so finish saving first.
      if (!(await sync.whenSaved())) {
        report({ tone: "error", message: "Your earlier changes are not saved yet. Resolve that first." });
        return;
      }
      const result = await expandKnowledgeNodeAction(map.id, path, text, sync.snapshot().map.version);
      if (!result.ok) {
        sync.adopt(result.latest);
        report({
          tone: "error",
          message: "The map changed in another window or tab, so no branches were added. Try again.",
        });
        return;
      }
      sync.adopt(result.map);
      if (result.added === 0) {
        report({
          tone: "info",
          message: result.question || "Your text did not suggest any new branches. Add some detail and try again.",
        });
        return;
      }
      setDrafts((current) => ({ ...current, [nodeId]: "" }));
      report({ tone: "info", message: `Added ${branchCount(result.added)}. Pick one below to go deeper.` });
      toast.success(`Added ${branchCount(result.added)} under "${title}".`);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not add branches.";
      report({ tone: "error", message: `${message} Your text is still here.` });
      toast.error(message);
    } finally {
      setGeneratingKey(null);
    }
  };

  const copyOutline = async () => {
    try {
      await navigator.clipboard.writeText(mapToMarkdown(map));
      toast.success("Outline copied as Markdown.");
    } catch {
      toast.error("Could not copy. Your browser blocked the clipboard.");
    }
  };

  const deleteWholeMap = () => {
    if (!window.confirm(`Delete "${map.subject}" and every node in it? This cannot be undone.`)) return;
    sync.pause();
    startDelete(async () => {
      try {
        await deleteMapAction(map.id);
        router.push("/learning/knowledge-map");
        router.refresh();
      } catch (err) {
        sync.resume();
        toast.error(err instanceof Error ? err.message : "Could not delete the map.");
      }
    });
  };

  return (
    <div className="space-y-4">
      <SetPageTitle title={map.subject} />
      <Link
        href="/learning/knowledge-map"
        className="inline-flex min-h-11 items-center gap-1 rounded-md text-sm text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-0"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden /> All maps
      </Link>

      {conflict && (
        <div role="alert" className="space-y-3 rounded-lg border border-border bg-card p-4">
          <p className="text-sm font-semibold">This map was changed in another window or tab.</p>
          <p className="text-sm text-muted-foreground">
            Your recent edits were not saved, and nothing was overwritten. Apply them to the latest version, or load the
            latest version and drop them.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" className="h-11 sm:h-9" onClick={() => sync.reapply()}>
              Apply my changes to the latest
            </Button>
            <Button type="button" variant="outline" className="h-11 sm:h-9" onClick={() => sync.discard()}>
              Load the latest and drop mine
            </Button>
          </div>
        </div>
      )}

      {failed && !conflict && (
        <div role="alert" className="space-y-3 rounded-lg border border-destructive/30 bg-destructive/5 p-4">
          <p className="text-sm font-semibold">Your latest changes are not saved.</p>
          <p className="text-sm text-muted-foreground">{failed}</p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" className="h-11 sm:h-9" onClick={() => sync.retry()}>
              Try saving again
            </Button>
            <Button type="button" variant="outline" className="h-11 sm:h-9" onClick={() => sync.discard()}>
              Drop these changes
            </Button>
          </div>
        </div>
      )}

      <Card>
        <CardContent className="flex flex-wrap items-start justify-between gap-3 p-4 sm:p-5">
          <div className="min-w-0 flex-1 space-y-1">
            {renamingSubject ? (
              <div className="max-w-md">
                <InlineEditForm
                  initialValue={map.subject}
                  disabled={conflict !== null}
                  onSave={renameSubject}
                  onCancel={() => setRenamingSubject(false)}
                />
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setRenamingSubject(true)}
                className="break-words rounded-md text-left text-2xl font-bold tracking-tight hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-3xl"
              >
                {map.subject}
              </button>
            )}
            <p role="status" className="text-xs text-muted-foreground">
              {nodeCount} of {MAX_MAP_NODES} nodes
              {saving ? " · Saving…" : pending > 0 && !conflict ? " · Unsaved changes" : ""}
            </p>
          </div>
          <Button variant="outline" size="sm" className="h-11 gap-2 sm:h-8" onClick={() => void copyOutline()}>
            <Copy className="h-4 w-4" aria-hidden /> Copy outline
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="h-11 gap-2 sm:h-8"
            disabled={isDeleting}
            onClick={deleteWholeMap}
          >
            <Trash2 className="h-4 w-4" /> {isDeleting ? "Deleting…" : "Delete map"}
          </Button>
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-sm text-muted-foreground">
          Find where your knowledge runs out: select a point, write what you know about it, and get the branches your
          words support. A point with no branches is your next thing to learn.
        </p>
        {map.root.subtopics.length === 0 && (
          <Button type="button" className="h-11 gap-2 sm:h-9" onClick={() => setSelectedPath([map.root.id])}>
            <Sparkles className="h-4 w-4" aria-hidden /> Write what you know
          </Button>
        )}
      </div>

      <MindMapCanvas
        label={`Knowledge map: ${map.subject}`}
        rootTitle={null}
        topics={topics}
        selectedPath={selectedPath}
        onSelectPath={setSelectedPath}
      />

      <KnowledgeNodePanel
        key={selectedKey ?? "none"}
        node={selectedNode}
        path={selectedPath ?? []}
        breadcrumb={breadcrumb}
        ops={ops}
        isOrigin={selectedPath?.length === 1}
        limitReached={nodeCount >= MAX_MAP_NODES}
        generating={generatingKey !== null && generatingKey === selectedKey}
        disabled={conflict !== null || (generatingKey !== null && generatingKey !== selectedKey)}
        text={selectedNode ? (drafts[selectedNode.id] ?? "") : ""}
        onTextChange={(value) => selectedNode && setDrafts((current) => ({ ...current, [selectedNode.id]: value }))}
        notesDraft={selectedNode ? (noteDrafts[selectedNode.id] ?? null) : null}
        onNotesDraftChange={(value) =>
          selectedNode && setNoteDrafts((current) => ({ ...current, [selectedNode.id]: value }))
        }
        feedback={selectedNode ? (feedback[selectedNode.id] ?? null) : null}
        onSelectPath={setSelectedPath}
        onGenerate={generate}
        onSaveNotes={saveNotes}
        onClose={() => setSelectedPath(null)}
      />
    </div>
  );
}
