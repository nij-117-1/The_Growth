// src/features/learning/roadmap/components/mindmap/RoadmapMindMap.tsx
/**
 * Roadmap mind map: the shared canvas plus the roadmap's node panel. Same data and operations as
 * the list view. Depth is the user's choice: the panel adds one level at a time.
 */
"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { MindMapCanvas } from "@/features/mindmap/components/MindMapCanvas";
import type { RoadmapMainPoint } from "../../types";
import { findAtPath, titlesAlongPath, type NodeOps } from "../../lib/tree";
import { NodePanel } from "./NodePanel";
import { MindMapPhone } from "./MindMapPhone";

const PHONE_QUERY = "(max-width: 767.98px)";

function subscribePhone(onChange: () => void): () => void {
  const query = window.matchMedia(PHONE_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

interface RoadmapMindMapProps {
  subject: string;
  /** Name of the master subject the roadmap belongs to, shown in the node panel. */
  masterSubject?: string | null;
  mainTopics: RoadmapMainPoint[];
  ops: NodeOps;
  /** Path key ("a/b/c") of the node whose expansion is running, or null. */
  generatingKey: string | null;
  disabled: boolean;
  /** Last generation error, passed on to the node panel. */
  error?: string | null;
  /** `count` is null for "best fit". */
  onGenerate: (path: string[], count: number | null, focus: string) => void;
}

export function RoadmapMindMap({ subject, masterSubject = null, mainTopics, ops, generatingKey, disabled, error, onGenerate }: RoadmapMindMapProps) {
  // A plain click marks a point done. The panel (options button) is the only place that adds or renames.
  const onCheck = (path: string[]) => ops.toggle(path);
  const [selectedPath, setSelectedPath] = useState<string[] | null>(null);
  const selectedKey = selectedPath ? selectedPath.join("/") : null;
  const selectedNode = selectedPath ? findAtPath(mainTopics, selectedPath) : null;
  const breadcrumb = useMemo(
    () => (selectedPath ? titlesAlongPath(mainTopics, selectedPath) : []),
    [selectedPath, mainTopics],
  );

  // The phone's branch trail lives here, so it survives closing the panel and rotating.
  const [branch, setBranch] = useState<string[]>([]);
  const isPhone = useSyncExternalStore(
    subscribePhone,
    () => window.matchMedia(PHONE_QUERY).matches,
    () => false,
  );

  const panel = (
    <NodePanel
      key={selectedKey ?? "none"}
      node={selectedNode}
      path={selectedPath ?? []}
      breadcrumb={breadcrumb}
      ops={ops}
      generating={generatingKey !== null && generatingKey === selectedKey}
      disabled={disabled || (generatingKey !== null && generatingKey !== selectedKey)}
      error={error}
      context={{ skill: subject, masterSubject }}
      onGenerate={onGenerate}
      onClose={() => setSelectedPath(null)}
      side={isPhone ? "bottom" : "right"}
    />
  );

  if (isPhone) {
    return (
      <MindMapPhone
        subject={subject}
        mainTopics={mainTopics}
        ops={ops}
        branch={branch}
        onBranchChange={setBranch}
        selectedPath={selectedPath}
        onSelectPath={setSelectedPath}
        onCheck={onCheck}
        panel={panel}
      />
    );
  }

  return (
    <div className="space-y-2">
      <p className="text-xs text-muted-foreground">
        Click a point to mark it done or undone. Checking a point checks everything under it. Done points are
        tinted with a check mark. Use a point's ⋯ button to rename it, add subpoints, or delete it.
        The number on a point shows how many it has. Use the arrow to hide or show its branch.
      </p>
      <MindMapCanvas
        label={`Mind map of ${subject}`}
        rootTitle={subject}
        topics={mainTopics}
        selectedPath={selectedPath}
        onSelectPath={setSelectedPath}
        onCheck={onCheck}
        showDone
      />
      {panel}
    </div>
  );
}
