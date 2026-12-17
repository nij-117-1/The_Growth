// src/features/learning/knowledge-map/components/KnowledgeMapEditor.tsx
/**
 * One knowledge map. Holds the map in local state, applies each edit optimistically, and saves the
 * whole map. The origin is the single starting node. Branches grow from it as the learner adds notes.
 */
"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MindMapCanvas } from "@/features/mindmap/components/MindMapCanvas";
import { InlineEditForm } from "@/features/learning/roadmap/components/InlineEditForm";
import { deleteMapAction, saveMapAction } from "../actions/maps";
import { expandKnowledgeNodeAction } from "../actions/expand";
import { findAtPath, flattenNodes, mapAtPath, removeAtPath, titlesAlongPath, type NodeOps } from "@/features/learning/roadmap/lib/tree";
import { KnowledgeNodePanel } from "./KnowledgeNodePanel";
import { MAX_MAP_NODES, type KnowledgeMap, type KnowledgeNode } from "../types";

interface KnowledgeMapEditorProps {
  initialMap: KnowledgeMap;
}

export function KnowledgeMapEditor({ initialMap }: KnowledgeMapEditorProps) {
  const router = useRouter();
  const [map, setMap] = useState<KnowledgeMap>(initialMap);
  const [selectedPath, setSelectedPath] = useState<string[] | null>(null);
  const [generatingKey, setGeneratingKey] = useState<string | null>(null);
  const [isSaving, startSave] = useTransition();
  const [renamingSubject, setRenamingSubject] = useState(false);
  const [isDeleting, startDelete] = useTransition();

  const topics = useMemo(() => [map.root], [map.root]);
  const selectedKey = selectedPath ? selectedPath.join("/") : null;
  const selectedNode = selectedPath ? findAtPath(topics, selectedPath) : null;
  const breadcrumb = useMemo(
    () => (selectedPath ? titlesAlongPath(topics, selectedPath) : []),
    [selectedPath, topics],
  );
  const nodeCount = useMemo(() => flattenNodes(topics).length, [topics]);

  /** Saves a new version of the map. On failure the previous version comes back. */
  const persist = (next: KnowledgeMap) => {
    const previous = map;
    setMap(next);
    startSave(async () => {
      try {
        const saved = await saveMapAction(next);
        setMap((current) => (current.id === saved.id ? { ...current, updatedAt: saved.updatedAt } : current));
      } catch (err) {
        setMap(previous);
        toast.error(err instanceof Error ? err.message : "Could not save the map.");
      }
    });
  };

  /** Applies a tree change to the root and saves. The origin is the only top-level node. */
  const changeTree = (change: (topics: KnowledgeNode[]) => KnowledgeNode[]) => {
    const [root] = change([map.root]);
    if (!root) return;
    persist({ ...map, root, updatedAt: new Date().toISOString() });
  };

  const ops: NodeOps = {
    toggle: () => {},
    rename: (path, title) => changeTree((list) => mapAtPath(list, path, (node) => ({ ...node, title }))),
    remove: (path) => {
      // The origin cannot be removed here. Delete the whole map instead.
      if (path.length <= 1) return;
      changeTree((list) => removeAtPath(list, path));
    },
    add: (parentPath, title) =>
      changeTree((list) =>
        mapAtPath(list, parentPath, (node) => ({
          ...node,
          subtopics: [...node.subtopics, { id: crypto.randomUUID(), title, notes: "", subtopics: [] }],
        })),
      ),
  };

  /** Asks the model for branches under the node. Returns true when the branches were added. */
  const generate = async (path: string[], text: string): Promise<boolean> => {
    if (nodeCount >= MAX_MAP_NODES) {
      toast.error(`A map can hold ${MAX_MAP_NODES} nodes. Remove some before adding more.`);
      return false;
    }
    const key = path.join("/");
    setGeneratingKey(key);
    try {
      const updated = await expandKnowledgeNodeAction(map.id, path, text);
      setMap((current) => {
        const [root] = mapAtPath([current.root], path, () => updated);
        return { ...current, root, updatedAt: new Date().toISOString() };
      });
      return true;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not add branches.");
      return false;
    } finally {
      setGeneratingKey(null);
    }
  };

  const renameSubject = (subject: string) => {
    setRenamingSubject(false);
    if (subject === map.subject) return;
    persist({ ...map, subject, updatedAt: new Date().toISOString() });
  };

  const deleteWholeMap = () => {
    if (!window.confirm(`Delete "${map.subject}" and every node in it? This cannot be undone.`)) return;
    startDelete(async () => {
      try {
        await deleteMapAction(map.id);
        router.push("/learning/knowledge-map");
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Could not delete the map.");
      }
    });
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="flex flex-wrap items-start justify-between gap-3 p-4 sm:p-5">
          <div className="min-w-0 flex-1 space-y-1">
            {renamingSubject ? (
              <div className="max-w-md">
                <InlineEditForm
                  initialValue={map.subject}
                  disabled={isSaving}
                  onSave={renameSubject}
                  onCancel={() => setRenamingSubject(false)}
                />
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setRenamingSubject(true)}
                className="text-left text-2xl font-bold tracking-tight hover:underline sm:text-3xl"
              >
                {map.subject}
              </button>
            )}
            <p className="text-xs text-muted-foreground">
              {nodeCount} of {MAX_MAP_NODES} nodes {isSaving && "· Saving…"}
            </p>
          </div>
          <Button variant="outline" size="sm" className="h-11 gap-2 sm:h-7" disabled={isDeleting} onClick={deleteWholeMap}>
            <Trash2 className="h-4 w-4" /> {isDeleting ? "Deleting…" : "Delete map"}
          </Button>
        </CardContent>
      </Card>

      <p className="text-sm text-muted-foreground">
        Select a point, write what you already know about it, and the model adds the branches your text supports. Select
        any new branch to go deeper.
      </p>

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
        generating={generatingKey !== null && generatingKey === selectedKey}
        disabled={isSaving || (generatingKey !== null && generatingKey !== selectedKey)}
        onGenerate={generate}
        onClose={() => setSelectedPath(null)}
      />
    </div>
  );
}
