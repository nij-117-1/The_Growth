/**
 * One knowledge map: canvas or outline, with a panel beside it (a sheet on phones). Each edit shows at
 * once and is saved in the background through MapSync, which sends one save at a time and checks the
 * map version. If the map changed in another tab, nothing is overwritten: the learner can re-apply
 * their edits to the latest map or drop them. Points are addressed by id, so moving one keeps it selected.
 */
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore, useTransition } from "react";
import { ArrowLeft, ChevronsDownUp, ChevronsUpDown, Copy, Download, PanelRight, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { MindMapCanvas } from "@/features/mindmap/components/MindMapCanvas";
import type { MindMapNode } from "@/features/mindmap/lib/layout";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { InlineEditForm } from "@/features/learning/roadmap/components/InlineEditForm";
import { cn } from "@/lib/utils";
import { deleteMapAction } from "../actions/maps";
import { allNodes, chainTo, findNode, isTentative } from "../lib/node-ops";
import { mapToMarkdown } from "../lib/outline";
import { useMapEditor } from "../hooks/useMapEditor";
import { KIND_LABEL, MAX_MAP_NODES, type KnowledgeMap, type KnowledgeNode } from "../types";
import { ConfirmDialog } from "./ConfirmDialog";
import { copyText, downloadText } from "./export";
import { KnowledgeNodePanel, type PanelTab } from "./KnowledgeNodePanel";
import { MapOverview } from "./MapOverview";
import { OutlineView } from "./OutlineView";

const WIDE = "(min-width: 1024px)";

function subscribeWide(notify: () => void): () => void {
  const query = window.matchMedia(WIDE);
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
}

function toView(node: KnowledgeNode): MindMapNode {
  return {
    id: node.id,
    title: node.title,
    pinned: node.pinned,
    tentative: isTentative(node),
    tag: node.kind === "topic" ? undefined : KIND_LABEL[node.kind],
    subtopics: node.subtopics.map(toView),
  };
}

export function KnowledgeMapEditor({ initialMap }: { initialMap: KnowledgeMap }) {
  const router = useRouter();
  const wide = useSyncExternalStore(subscribeWide, () => window.matchMedia(WIDE).matches, () => true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set());
  const [viewChoice, setViewChoice] = useState<"map" | "outline" | null>(null);
  const [tab, setTab] = useState<PanelTab>("grow");
  const [search, setSearch] = useState("");
  const [sheetOverview, setSheetOverview] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [isDeleting, startDelete] = useTransition();

  const editor = useMapEditor(initialMap, { select: setSelectedId, focus: setFocusId });
  const { map, pending, saving, conflict, failed } = editor.view;
  const root = map.root;
  const view = viewChoice ?? (wide ? "map" : "outline");

  const chain = selectedId ? chainTo(root, selectedId) : null;
  const shownRoot = (focusId && findNode(root, focusId)) || root;
  const topics = useMemo(() => [toView(shownRoot)], [shownRoot]);
  const nodes = useMemo(() => allNodes(root), [root]);
  const selectedPath = useMemo(() => {
    const path = selectedId ? chainTo(shownRoot, selectedId) : null;
    return path ? path.map((node) => node.id) : null;
  }, [shownRoot, selectedId]);

  const toggle = useCallback((id: string) => {
    setCollapsed((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  /** Selects a point anywhere in the map: opens the branches above it and leaves focus mode if needed. */
  const reveal = useCallback(
    (id: string) => {
      const path = chainTo(root, id);
      if (!path) return;
      setCollapsed((current) => {
        const next = new Set(current);
        for (const node of path.slice(0, -1)) next.delete(node.id);
        return next;
      });
      setFocusId((current) => (current && !path.some((node) => node.id === current) ? null : current));
      setSelectedId(id);
      setSheetOverview(false);
    },
    [root],
  );

  const matches = search.trim()
    ? nodes.filter((node) => `${node.title}\n${node.notes}`.toLowerCase().includes(search.trim().toLowerCase())).slice(0, 8)
    : [];

  const unsaved = pending > 0 || editor.hasDrafts;
  useEffect(() => {
    if (!unsaved) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved]);

  const deleteWholeMap = () =>
    editor.confirm({
      title: `Delete “${map.subject}”?`,
      description: "The map, every point in it, and its chats are removed. This cannot be undone.",
      action: "Delete map",
      run: () => {
        editor.sync.pause();
        startDelete(async () => {
          try {
            await deleteMapAction(map.id);
            router.push("/learning/knowledge-map");
            router.refresh();
          } catch {
            editor.sync.resume();
            toast.error("Could not delete the map.");
          }
        });
      },
    });

  const controller = chain ? editor.controller(chain) : null;
  const panel = controller ? (
    <KnowledgeNodePanel
      key={controller.node.id}
      c={controller}
      tab={tab}
      onTabChange={setTab}
      onClose={wide ? () => setSelectedId(null) : undefined}
    />
  ) : (
    <MapOverview
      root={root}
      busy={editor.uiOf(root.id).busy === "synthesise"}
      notice={editor.uiOf(root.id).notice.synthesise}
      locked={editor.locked}
      onSelect={reveal}
      onSynthesise={() => void editor.controller([root]).synthesise()}
    />
  );

  const focusChain = focusId ? chainTo(root, focusId) : null;

  return (
    <div className="space-y-3">
      <SetPageTitle title={map.subject} />
      <Link
        href="/learning/knowledge-map"
        className="inline-flex min-h-11 items-center gap-1 rounded-md text-sm text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-0"
      >
        <ArrowLeft className="size-4" aria-hidden /> All maps
      </Link>

      {conflict && (
        <div role="alert" className="space-y-3 rounded-lg border border-border bg-card p-4">
          <p className="text-sm font-semibold">This map was changed in another window or tab.</p>
          <p className="text-sm text-muted-foreground">
            Your recent edits were not saved, and nothing was overwritten. Apply them to the latest version, or load the latest
            version and drop them.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" className="h-11 sm:h-9" onClick={() => editor.sync.reapply()}>
              Apply my changes to the latest
            </Button>
            <Button type="button" variant="outline" className="h-11 sm:h-9" onClick={() => editor.sync.discard()}>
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
            <Button type="button" className="h-11 sm:h-9" onClick={() => editor.sync.retry()}>
              Try saving again
            </Button>
            <Button type="button" variant="outline" className="h-11 sm:h-9" onClick={() => editor.sync.discard()}>
              Drop these changes
            </Button>
          </div>
        </div>
      )}

      <header className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1 basis-60">
          {renaming ? (
            <div className="max-w-md">
              <InlineEditForm
                initialValue={map.subject}
                disabled={conflict !== null}
                onSave={(subject) => {
                  setRenaming(false);
                  editor.renameSubject(subject);
                }}
                onCancel={() => setRenaming(false)}
              />
            </div>
          ) : (
            <h1>
              <button
                type="button"
                onClick={() => setRenaming(true)}
                title="Rename map"
                className="break-words rounded-md text-left text-2xl font-bold tracking-tight hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {map.subject}
              </button>
            </h1>
          )}
          <p role="status" className="text-xs text-muted-foreground">
            {nodes.length} of {MAX_MAP_NODES} points
            {map.source ? ` · From ${map.source.label}` : ""}
            {saving ? " · Saving…" : pending > 0 && !conflict ? " · Unsaved changes" : " · Saved"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" className="h-11 gap-2 sm:h-8" onClick={() => void copyText(mapToMarkdown(map), "Outline copied as Markdown.")}>
            <Copy className="size-4" aria-hidden /> Copy
          </Button>
          <Button variant="outline" className="h-11 gap-2 sm:h-8" onClick={() => downloadText(map.subject, mapToMarkdown(map))}>
            <Download className="size-4" aria-hidden /> Download
          </Button>
          <Button variant="outline" className="h-11 gap-2 sm:h-8" disabled={isDeleting} onClick={deleteWholeMap}>
            <Trash2 className="size-4" aria-hidden /> {isDeleting ? "Deleting…" : "Delete map"}
          </Button>
        </div>
      </header>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-0 flex-1 basis-52 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            type="search"
            aria-label="Find a point by title or notes"
            placeholder="Find a point…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape") setSearch("");
              if (event.key === "Enter" && matches[0]) {
                reveal(matches[0].id);
                setSearch("");
              }
            }}
            className="h-11 pl-8 sm:h-8"
          />
          {search.trim() && (
            <div className="absolute inset-x-0 top-full z-30 mt-1 rounded-lg border border-border bg-popover p-1 shadow-md">
              {matches.length === 0 ? (
                <p role="status" className="p-2 text-sm text-muted-foreground">
                  No point matches.
                </p>
              ) : (
                <ul aria-label="Matching points">
                  {matches.map((node) => (
                    <li key={node.id}>
                      <Button
                        type="button"
                        variant="ghost"
                        className="h-auto min-h-11 w-full justify-start whitespace-normal text-left sm:min-h-8"
                        onClick={() => {
                          reveal(node.id);
                          setSearch("");
                        }}
                      >
                        {node.title}
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        <div role="group" aria-label="View" className="flex rounded-lg border border-border p-0.5">
          {(["map", "outline"] as const).map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={view === option}
              onClick={() => setViewChoice(option)}
              className={cn(
                "min-h-10 rounded-md px-3 text-sm capitalize focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-7",
                view === option && "bg-muted font-semibold",
              )}
            >
              {option}
            </button>
          ))}
        </div>
        <Button variant="ghost" size="icon" className="size-11 sm:size-8" aria-label="Collapse all branches" title="Collapse all" onClick={() => setCollapsed(new Set(nodes.filter((n) => n.id !== shownRoot.id && n.subtopics.length).map((n) => n.id)))}>
          <ChevronsDownUp className="size-4" aria-hidden />
        </Button>
        <Button variant="ghost" size="icon" className="size-11 sm:size-8" aria-label="Expand all branches" title="Expand all" onClick={() => setCollapsed(new Set())}>
          <ChevronsUpDown className="size-4" aria-hidden />
        </Button>
        {!wide && (
          <Button variant="outline" className="h-11 gap-2" onClick={() => setSheetOverview(true)}>
            <PanelRight className="size-4" aria-hidden /> Overview
          </Button>
        )}
      </div>

      {focusChain && focusChain.length > 1 && (
        <nav aria-label="Focused branch" className="flex flex-wrap items-center gap-1 text-sm">
          <span className="text-muted-foreground">Showing only:</span>
          {focusChain.map((node, index) => (
            <span key={node.id} className="flex items-center gap-1">
              {index > 0 && <span aria-hidden>›</span>}
              <button
                type="button"
                aria-current={index === focusChain.length - 1 ? "page" : undefined}
                onClick={() => setFocusId(index === 0 ? null : node.id)}
                className="min-h-8 rounded px-1 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring aria-[current]:font-semibold"
              >
                {node.title}
              </button>
            </span>
          ))}
          <Button variant="ghost" size="sm" onClick={() => setFocusId(null)}>
            Show whole map
          </Button>
        </nav>
      )}

      <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,26rem)]">
        <div className="min-w-0">
          {view === "map" ? (
            <MindMapCanvas
              label={`Knowledge map: ${map.subject}`}
              rootTitle={null}
              topics={topics}
              selectedPath={selectedPath}
              onSelectPath={(path) => setSelectedId(path[path.length - 1])}
              collapsed={collapsed}
              onToggleCollapse={toggle}
              followSelection
              className="h-[72dvh] min-h-[420px]"
            />
          ) : (
            <OutlineView root={shownRoot} selectedId={selectedId} collapsed={collapsed} onSelect={setSelectedId} onToggle={toggle} />
          )}
        </div>
        {wide && (
          <aside
            aria-label={controller ? "Selected point" : "Map overview"}
            className="max-h-[72dvh] min-h-[420px] overflow-y-auto rounded-lg border border-border bg-card p-4"
            onKeyDown={(event) => {
              const typing = event.target instanceof HTMLElement && event.target.closest("input, textarea, select");
              if (event.key === "Escape" && !typing) setSelectedId(null);
            }}
          >
            {panel}
          </aside>
        )}
      </div>

      {!wide && (
        <Sheet
          open={controller !== null || sheetOverview}
          onOpenChange={(open) => {
            if (open) return;
            setSelectedId(null);
            setSheetOverview(false);
          }}
        >
          <SheetContent
            // Tapping a toast's Undo must not close the sheet.
            onInteractOutside={(event) => {
              if (event.target instanceof Element && event.target.closest("[data-sonner-toaster]")) event.preventDefault();
            }}
            side="right" className="w-full overflow-y-auto px-4 pb-8 pt-12 data-[side=right]:w-full data-[side=right]:sm:max-w-md">
            <SheetTitle className="sr-only">{controller ? controller.node.title : "Map overview"}</SheetTitle>
            <SheetDescription className="sr-only">Tools for this {controller ? "point" : "map"}</SheetDescription>
            {panel}
          </SheetContent>
        </Sheet>
      )}

      <ConfirmDialog request={editor.confirmation} onClose={() => editor.confirm(null)} />
    </div>
  );
}
