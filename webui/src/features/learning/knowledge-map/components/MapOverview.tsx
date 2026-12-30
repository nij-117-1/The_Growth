/** Shown beside the map when no point is selected: progress, cruxes, what to explore, and the map summary. */
"use client";

import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { allNodes, coverage, isTentative } from "../lib/node-ops";
import type { KnowledgeNode, MapGroup } from "../types";
import { InlineEditForm } from "@/features/learning/roadmap/components/InlineEditForm";
import { useState } from "react";
import { MapGuide, type GuideState } from "./MapGuide";
import type { Notice } from "./node/controller";
import { Synthesis } from "./Synthesis";

interface MapOverviewProps {
  root: KnowledgeNode;
  busy: boolean;
  notice?: Notice;
  locked: boolean;
  onSelect: (id: string) => void;
  onSynthesise: () => void;
  guide: GuideState;
  groups: MapGroup[];
  onPickGroup: (ids: string[]) => void;
  onRenameGroup: (groupId: string, title: string) => void;
  onUngroup: (groupId: string) => void;
}

export function MapOverview({ root, busy, notice, locked, onSelect, onSynthesise, guide, groups, onPickGroup, onRenameGroup, onUngroup }: MapOverviewProps) {
  const [renaming, setRenaming] = useState<string | null>(null);
  const stats = coverage(root);
  const nodes = allNodes(root);
  const cruxes = nodes.filter((node) => node.pinned);
  const next = nodes.filter((node) => node.id !== root.id && node.subtopics.length === 0 && (isTentative(node) || !node.notes.trim())).slice(0, 5);

  const shownGroups = groups
    .map((group) => ({ ...group, ids: nodes.filter((node) => node.groupId === group.id).map((node) => node.id) }))
    .filter((group) => group.ids.length > 0);

  const points = (title: string, list: KnowledgeNode[], empty: string) => (
    <section className="space-y-1">
      <h3 className="text-sm font-semibold">{title}</h3>
      {list.length === 0 ? (
        <p className="text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ul>
          {list.map((node) => (
            <li key={node.id}>
              <Button type="button" variant="ghost" className="h-auto min-h-11 w-full justify-start whitespace-normal text-left md:min-h-8 max-md:min-h-11" onClick={() => onSelect(node.id)}>
                {node.title}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );

  return (
    <div className="space-y-5">
      <div className="space-y-1">
        <h2 className="text-lg font-semibold">Overview</h2>
        <p className="text-sm">
          {stats.yours} of {stats.total} points are yours. {stats.toExplore} still to explore.
        </p>
        <div role="img" aria-label={`${stats.yours} of ${stats.total} points are yours`} className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
          <div className="h-full rounded-full bg-primary" style={{ width: `${stats.total ? Math.round((stats.yours / stats.total) * 100) : 0}%` }} />
        </div>
        <p className="text-xs text-muted-foreground">
          Select a point to ask the tutor, break it into subpoints, or take notes. Dashed points were suggested or imported.
        </p>
      </div>
      {/* A blank map shows its own start card in the page, so the button appears here only when the root already has notes. */}
      {root.subtopics.length === 0 && root.notes.trim() !== "" && (
        <Button type="button" className="h-11 sm:h-11 w-full gap-2 md:h-9" onClick={() => onSelect(root.id)}>
          <Sparkles className="size-4" aria-hidden /> Write what you know
        </Button>
      )}
      {shownGroups.length > 0 && (
        <section className="space-y-2">
          <h3 className="text-sm font-semibold">Groups</h3>
          <ul className="space-y-2">
            {shownGroups.map((group) =>
              renaming === group.id ? (
                <li key={group.id}>
                  <InlineEditForm
                    initialValue={group.title}
                    disabled={locked}
                    onSave={(title) => {
                      onRenameGroup(group.id, title);
                      setRenaming(null);
                    }}
                    onCancel={() => setRenaming(null)}
                  />
                </li>
              ) : (
                <li key={group.id} className="space-y-1 rounded-md border border-border p-2">
                  <p className="break-words text-sm font-medium">
                    {group.title} <span className="font-normal text-muted-foreground">({group.ids.length})</span>
                  </p>
                  <div className="flex flex-wrap gap-1">
                    <Button type="button" variant="outline" size="sm" className="h-11 md:h-7" onClick={() => onPickGroup(group.ids)}>
                      Ask about it
                    </Button>
                    <Button type="button" variant="ghost" size="sm" className="h-11 md:h-7" disabled={locked} onClick={() => setRenaming(group.id)}>
                      Rename
                    </Button>
                    <Button type="button" variant="ghost" size="sm" className="h-11 md:h-7" disabled={locked} onClick={() => onUngroup(group.id)}>
                      Ungroup
                    </Button>
                  </div>
                </li>
              ),
            )}
          </ul>
        </section>
      )}
      {points("Cruxes", cruxes, "Pin the points the rest depends on.")}
      {points("Where your knowledge runs out", next, "Every branch end has notes. Go one level deeper.")}
      <section className="space-y-2">
        <Button type="button" variant="outline" className="h-11 sm:h-11 w-full gap-2 md:h-9" disabled={busy || locked || (root.subtopics.length === 0 && !root.notes)} onClick={onSynthesise}>
          <Sparkles className="size-4" aria-hidden /> {root.synthesis ? "Summarise the map again" : "Summarise the map"}
        </Button>
        <p className="text-xs text-muted-foreground">Sends the map&apos;s titles, notes, and reference text to the AI model.</p>
        <Synthesis node={root} busy={busy} notice={notice} />
      </section>
      <MapGuide guide={guide} />
    </div>
  );
}
