/** Shown beside the map when no point is selected: progress, cruxes, what to explore, and the map summary. */
"use client";

import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { allNodes, coverage, isTentative } from "../lib/node-ops";
import type { KnowledgeNode } from "../types";
import type { Notice } from "./node/controller";
import { Synthesis } from "./Synthesis";

interface MapOverviewProps {
  root: KnowledgeNode;
  busy: boolean;
  notice?: Notice;
  locked: boolean;
  onSelect: (id: string) => void;
  onSynthesise: () => void;
}

export function MapOverview({ root, busy, notice, locked, onSelect, onSynthesise }: MapOverviewProps) {
  const stats = coverage(root);
  const nodes = allNodes(root);
  const cruxes = nodes.filter((node) => node.pinned);
  const next = nodes.filter((node) => node.id !== root.id && node.subtopics.length === 0 && (isTentative(node) || !node.notes.trim())).slice(0, 5);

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
        <p className="text-xs text-muted-foreground">
          Select a point to grow it, ask about it, or reorganise it. Dashed points were suggested or imported.
        </p>
      </div>
      {root.subtopics.length === 0 && (
        <Button type="button" className="h-11 sm:h-11 w-full gap-2 md:h-9" onClick={() => onSelect(root.id)}>
          <Sparkles className="size-4" aria-hidden /> Write what you know
        </Button>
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
    </div>
  );
}
