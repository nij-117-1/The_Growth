/**
 * One knowledge map: canvas or outline, with a panel beside it (a sheet on phones). Each edit shows at
 * once and is saved in the background through MapSync, which sends one save at a time and checks the
 * map version. If the map changed in another tab, nothing is overwritten: the learner can re-apply
 * their edits to the latest map or drop them. Points are addressed by id, so moving one keeps it selected.
 *
 * Adopted design (design-lab, 2026-12-30). Differs on purpose: a new map shows a "Start with what you
 * already know" card with one button, instead of relying on the phone overview to find the first step;
 * the phone's "More map actions" button sits beside the title so the toolbar stays on one row; the
 * hint text matches the button labels.
 */
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore, useTransition } from "react";
import { ArrowLeft, ChevronsDownUp, ChevronsUpDown, Copy, Download, Ellipsis, ListChecks, PanelLeftClose, PanelLeftOpen, PanelRight, Pencil, Search, Trash2, Wand2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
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
import { useMapGuide } from "../hooks/useMapGuide";
import { KIND_LABEL, MAX_MAP_NODES, type KnowledgeMap, type KnowledgeNode } from "../types";
import { ConfirmDialog } from "./ConfirmDialog";
import { copyText, downloadText } from "./export";
import { KnowledgeNodePanel, type PanelTab } from "./KnowledgeNodePanel";
import { MapOverview } from "./MapOverview";
import { OutlineView } from "./OutlineView";
import { KindBadge, kindColor } from "./kinds";
import { SelectionPanel } from "./SelectionPanel";

const WIDE = "(min-width: 1024px)";

function subscribeWide(notify: () => void): () => void {
  const query = window.matchMedia(WIDE);
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
}

/** Below `md`: the canvas opens full screen and panels come up from the bottom. */
const PHONE = "(max-width: 767.98px)";

function subscribePhone(notify: () => void): () => void {
  const query = window.matchMedia(PHONE);
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
}

/** A toast's Undo sits outside the open layer; tapping it must not close that layer. */
function keepOpenForToast(event: { target: EventTarget | null; preventDefault: () => void }) {
  if (event.target instanceof Element && event.target.closest("[data-sonner-toaster]")) event.preventDefault();
}

const PHONE_SHEET =
  "overflow-y-auto overscroll-contain rounded-t-xl px-4 pb-[max(2rem,env(safe-area-inset-bottom))] [&>[data-slot=sheet-close]]:size-11";

function toView(node: KnowledgeNode): MindMapNode {
  return {
    id: node.id,
    title: node.title,
    pinned: node.pinned,
    tentative: isTentative(node),
    tag: node.kind === "topic" ? undefined : KIND_LABEL[node.kind],
    accent: node.kind === "topic" ? undefined : kindColor(node.kind),
    offset: node.offset,
    subtopics: node.subtopics.map(toView),
  };
}

export function KnowledgeMapEditor({ initialMap }: { initialMap: KnowledgeMap }) {
  const router = useRouter();
  const wide = useSyncExternalStore(subscribeWide, () => window.matchMedia(WIDE).matches, () => true);
  const phone = useSyncExternalStore(subscribePhone, () => window.matchMedia(PHONE).matches, () => false);
  const [menuOpen, setMenuOpen] = useState(false);
  // Rename starts after the menu sheet has closed, or its focus trap would take the focus back.
  const [renameAfterClose, setRenameAfterClose] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set());
  const [viewChoice, setViewChoice] = useState<"map" | "outline" | null>(null);
  /** Desktop only: whether the point panel sidebar on the left is open. */
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [tab, setTab] = useState<PanelTab>("ask");
  const [search, setSearch] = useState("");
  const [sheetOverview, setSheetOverview] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [isDeleting, startDelete] = useTransition();
  const [picking, setPicking] = useState(false);
  const [picked, setPicked] = useState<Set<string>>(() => new Set());
  // Narrow screens open the selection's panel only on request, so more points can be ticked first.
  const [selectionOpen, setSelectionOpen] = useState(false);

  const editor = useMapEditor(initialMap, { select: setSelectedId, focus: setFocusId });
  const { map, pending, saving, conflict, failed } = editor.view;
  const root = map.root;
  const guide = useMapGuide(initialMap.id, initialMap.guide);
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

  /** Ticks or unticks a point. The open point counts as the first tick. */
  const pick = useCallback(
    (id: string) => {
      setPicked((current) => {
        const next = new Set(current);
        if (next.size === 0 && selectedId && selectedId !== id) next.add(selectedId);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return next;
      });
      setPicking(true);
      setSelectedId(null);
    },
    [selectedId],
  );
  const stopPicking = () => {
    setPicking(false);
    setPicked(new Set());
    setSelectionOpen(false);
  };
  const pickedNodes = nodes.filter((node) => picked.has(node.id));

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
            router.push("/learn/knowledge-map");
            router.refresh();
          } catch {
            editor.sync.resume();
            toast.error("Could not delete the map.");
          }
        });
      },
    });

  const controller = chain ? editor.controller(chain) : null;
  const showSelection = !controller && pickedNodes.length > 1;
  const panel = controller ? (
    <KnowledgeNodePanel
      key={controller.node.id}
      c={controller}
      tab={tab}
      onTabChange={setTab}
      onClose={wide ? () => setSelectedId(null) : undefined}
    />
  ) : showSelection ? (
    <SelectionPanel
      thread={editor.thread(pickedNodes)}
      onRemove={pick}
      onGroup={(title) => editor.createGroup(picked, title)}
      onClose={wide ? stopPicking : undefined}
    />
  ) : (
    <MapOverview
      root={root}
      busy={editor.uiOf(root.id).busy === "synthesise"}
      notice={editor.uiOf(root.id).notice.synthesise}
      locked={editor.locked}
      onSelect={reveal}
      onSynthesise={() => void editor.controller([root]).synthesise()}
      guide={guide}
      groups={map.groups}
      onPickGroup={(ids) => {
        setPicked(new Set(ids));
        setPicking(true);
        setSheetOverview(false);
        setSelectionOpen(true);
        if (ids.length === 1) reveal(ids[0]);
      }}
      onRenameGroup={editor.renameGroup}
      onUngroup={editor.ungroup}
    />
  );

  const groups = map.groups.map((group) => ({ ...group, memberIds: nodes.filter((node) => node.groupId === group.id).map((node) => node.id) }));
  const usedKinds = [...new Set(nodes.map((node) => node.kind))];
  const nudged = nodes.some((node) => node.offset);
  /** A new map: no branches and nothing written at the root yet. */
  const isBlank = root.subtopics.length === 0 && !root.notes.trim();

  /** Shown while picking, on the page and inside the full-screen map. */
  const selectionBar = picking && (
    <div role="status" className="flex flex-wrap items-center gap-2 rounded-lg border border-primary/40 bg-primary/5 px-3 py-1.5 text-sm">
      <span className="min-w-0 flex-1">
        {pickedNodes.length === 0 ? "Tap points to select them." : `${pickedNodes.length} selected${pickedNodes.length === 1 ? ". Pick one more to ask about them together." : ""}`}
      </span>
      {!wide && (
        <Button type="button" className="h-11" disabled={pickedNodes.length < 2} onClick={() => setSelectionOpen(true)}>
          Ask or group
        </Button>
      )}
      <Button type="button" variant="ghost" className="h-11 md:h-8" onClick={stopPicking}>
        Cancel
      </Button>
    </div>
  );

  const focusChain = focusId ? chainTo(root, focusId) : null;
  const fullScreenMap = phone && view === "map";
  const status = `${saving ? "Saving…" : pending > 0 && !conflict ? "Unsaved changes" : "Saved"}`;

  const copyMap = () => void copyText(mapToMarkdown(map), "Outline copied as Markdown.");
  const downloadMap = () => downloadText(map.subject, mapToMarkdown(map));
  const collapseAll = () => setCollapsed(new Set(nodes.filter((n) => n.id !== shownRoot.id && n.subtopics.length).map((n) => n.id)));
  const expandAll = () => setCollapsed(new Set());

  /** Shown on the page, or inside the full-screen map so a failed save is never hidden behind it. */
  const saveAlerts = (
    <>
      {conflict && (
        <div role="alert" className="space-y-3 rounded-lg border border-border bg-card p-4">
          <p className="text-sm font-semibold">This map was changed in another window or tab.</p>
          <p className="text-sm text-muted-foreground">
            Your recent edits were not saved, and nothing was overwritten. Apply them to the latest version, or load the latest
            version and drop them.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" className="h-11 sm:h-11 md:h-9 max-md:h-auto max-md:min-h-11 max-md:whitespace-normal" onClick={() => editor.sync.reapply()}>
              Apply my changes to the latest
            </Button>
            <Button type="button" variant="outline" className="h-11 sm:h-11 md:h-9 max-md:h-auto max-md:min-h-11 max-md:whitespace-normal" onClick={() => editor.sync.discard()}>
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
            <Button type="button" className="h-11 sm:h-11 md:h-9 max-md:h-11" onClick={() => editor.sync.retry()}>
              Try saving again
            </Button>
            <Button type="button" variant="outline" className="h-11 sm:h-11 md:h-9 max-md:h-11" onClick={() => editor.sync.discard()}>
              Drop these changes
            </Button>
          </div>
        </div>
      )}
    </>
  );

  const canvas = (className: string) => (
    <MindMapCanvas
      label={`Knowledge map: ${map.subject}`}
      rootTitle={null}
      topics={topics}
      selectedPath={selectedPath}
      onSelectPath={(path) => setSelectedId(path[path.length - 1])}
      // On a phone a swipe that starts on a card must pan, not move it.
      onMove={editor.locked || phone ? undefined : editor.moveNodes}
      groups={groups}
      picked={picked}
      picking={picking}
      onPick={pick}
      collapsed={collapsed}
      onToggleCollapse={toggle}
      followSelection
      className={className}
    />
  );

  return (
    <div className="space-y-3">
      <SetPageTitle title={map.subject} />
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
                className="max-md:min-h-11 break-words rounded-md text-left text-2xl font-bold tracking-tight hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {map.subject}
              </button>
            </h1>
          )}
          <p role="status" className="text-xs text-muted-foreground">
            {nodes.length} of {MAX_MAP_NODES} points
            {map.source ? ` · From ${map.source.label}` : ""}
            {` · ${status}`}
          </p>
        </div>
        {/* Phones: the map actions open from here, beside the title, so the toolbar below keeps one row. */}
        {phone && (
          <Button variant="outline" size="icon" className="size-11 shrink-0" aria-label="More map actions" aria-haspopup="dialog" onClick={() => setMenuOpen(true)}>
            <Ellipsis className="size-5" aria-hidden />
          </Button>
        )}
        <div className="flex flex-wrap gap-2 max-md:hidden">
          <Button variant="outline" className="h-11 sm:h-11 gap-2 md:h-8" onClick={copyMap}>
            <Copy className="size-4" aria-hidden /> Copy
          </Button>
          <Button variant="outline" className="h-11 sm:h-11 gap-2 md:h-8" onClick={downloadMap}>
            <Download className="size-4" aria-hidden /> Download
          </Button>
          <Button variant="outline" className="h-11 sm:h-11 gap-2 md:h-8" disabled={isDeleting} onClick={deleteWholeMap}>
            <Trash2 className="size-4" aria-hidden /> {isDeleting ? "Deleting…" : "Delete map"}
          </Button>
        </div>
      </header>

      {/* Back link sits below the title (standard 3.1), not above it. */}
      <Link
        href="/learn/knowledge-map"
        className="inline-flex min-h-11 items-center gap-1 rounded-md text-sm max-md:pr-3 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:min-h-0"
      >
        <ArrowLeft className="size-4" aria-hidden /> All maps
      </Link>

      {!fullScreenMap && saveAlerts}

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-0 flex-1 basis-52 sm:max-w-xs max-md:max-w-none max-md:basis-full">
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
            className="h-11 sm:h-11 pl-8 md:h-8 max-md:h-11"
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
                        className="h-auto min-h-11 w-full justify-start whitespace-normal text-left md:min-h-8 max-md:min-h-11"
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

        <div role="group" aria-label="View" className="flex rounded-lg border border-border p-0.5 max-md:flex-1">
          {(["map", "outline"] as const).map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={view === option}
              onClick={() => setViewChoice(option)}
              className={cn(
                "min-h-10 rounded-md px-3 text-sm capitalize max-md:min-h-11 max-md:flex-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:min-h-7",
                view === option && "bg-muted font-semibold",
              )}
            >
              {option}
            </button>
          ))}
        </div>
        <Button variant="ghost" size="icon" className="size-11 md:size-8 max-md:hidden" aria-label="Collapse all branches" title="Collapse all" onClick={collapseAll}>
          <ChevronsDownUp className="size-4" aria-hidden />
        </Button>
        <Button variant="ghost" size="icon" className="size-11 md:size-8 max-md:hidden" aria-label="Expand all branches" title="Expand all" onClick={expandAll}>
          <ChevronsUpDown className="size-4" aria-hidden />
        </Button>
        <Button
          variant={picking ? "secondary" : "outline"}
          className="h-11 gap-2 md:h-8"
          aria-pressed={picking}
          title="Select several points to ask about them or group them (or Shift-click)"
          onClick={() => {
            if (picking) return stopPicking();
            setPicking(true);
            if (selectedId) setPicked(new Set([selectedId]));
            setSelectedId(null);
          }}
        >
          <ListChecks className="size-4" aria-hidden /> Select
        </Button>
        {nudged && view === "map" && (
          <Button variant="ghost" className="h-11 gap-2 md:h-8" title="Put every point back in its automatic place" disabled={editor.locked} onClick={editor.tidy}>
            <Wand2 className="size-4" aria-hidden /> Tidy up
          </Button>
        )}
        {!wide && (
          <Button variant="outline" className="h-11 gap-2" onClick={() => setSheetOverview(true)}>
            <PanelRight className="size-4" aria-hidden /> <span className="max-[360px]:sr-only">Overview</span>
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
                className="min-h-8 rounded px-1 max-md:min-h-11 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring aria-[current]:font-semibold"
              >
                {node.title}
              </button>
            </span>
          ))}
          <Button variant="ghost" size="sm" className="max-md:h-11" onClick={() => setFocusId(null)}>
            Show whole map
          </Button>
        </nav>
      )}

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <p className="text-xs text-muted-foreground">
          {isBlank
            ? "Tap the point, or use the button below, to start."
            : view === "map" && !phone
              ? "Click a point to ask or add. Drag to move it. Shift-click several to ask about them or group them."
              : "Tap a point to ask or add. Use Select to ask about several."}
        </p>
        {usedKinds.length > 1 && (
          <ul aria-label="Point types" className="flex flex-wrap gap-x-3">
            {usedKinds.map((kind) => (
              <li key={kind}>
                <KindBadge kind={kind} />
              </li>
            ))}
          </ul>
        )}
      </div>
      {isBlank && !picking && (
        <section aria-labelledby="start-map-heading" className="space-y-2 rounded-xl border border-dashed border-border p-4">
          <h2 id="start-map-heading" className="text-base font-semibold">
            Start with what you already know
          </h2>
          <p className="text-sm text-muted-foreground">
            Write one sentence about {map.subject} in your own words. Then add the parts it depends on as branches under it. Branches you have not explained yet stay dashed, so the gaps show.
          </p>
          <Button type="button" className="h-11 md:h-9" onClick={() => reveal(root.id)} disabled={conflict !== null}>
            Write what you know
          </Button>
        </section>
      )}
      {!fullScreenMap && selectionBar}

      {/*
        Desktop: the point panel sits on the right, as a fixed-height sidebar. Its header and tabs stay
        put, the body scrolls, and the tutor's input is pinned at the foot. It can be hidden to give the
        map the full width; a narrow rail keeps the show button in reach. Phones stack as before.
      */}
      <div
        className={
          wide
            ? sidebarOpen
              ? "grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,26rem)]"
              : "grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_2.75rem]"
            : "grid items-start gap-3"
        }
      >
        <div className="min-w-0">
          {view === "map" && !phone ? (
            canvas("h-[72dvh] min-h-[420px]")
          ) : (
            <OutlineView root={shownRoot} selectedId={selectedId} collapsed={collapsed} onSelect={setSelectedId} onToggle={toggle} picking={picking} picked={picked} onPick={pick} />
          )}
        </div>
        {wide && !sidebarOpen && (
          <div className="flex justify-center rounded-lg border border-border bg-card p-1">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-11 md:size-8"
              aria-label="Show the side panel"
              aria-expanded={false}
              onClick={() => setSidebarOpen(true)}
            >
              <PanelLeftOpen className="size-4" aria-hidden />
            </Button>
          </div>
        )}
        {wide && sidebarOpen && (
          <aside
            aria-label={controller ? "Selected point" : showSelection ? "Selected points" : "Map overview"}
            className="flex h-[72dvh] min-h-[420px] flex-col overflow-hidden rounded-lg border border-border bg-card p-4"
            onKeyDown={(event) => {
              const typing = event.target instanceof HTMLElement && event.target.closest("input, textarea, select");
              if (event.key !== "Escape" || typing) return;
              setSelectedId(null);
              if (showSelection) stopPicking();
            }}
          >
            <div className="mb-1 flex shrink-0 justify-end">
              <Button type="button" variant="ghost" size="sm" className="h-11 gap-1.5 md:h-7" aria-label="Hide the side panel" aria-expanded onClick={() => setSidebarOpen(false)}>
                <PanelLeftClose className="size-4" aria-hidden /> Hide panel
              </Button>
            </div>
            <div className="flex min-h-0 flex-1 flex-col">
              {controller ? panel : <div className="min-h-0 flex-1 overflow-y-auto">{panel}</div>}
            </div>
          </aside>
        )}
      </div>

      {fullScreenMap && (
        <Dialog open onOpenChange={(open) => !open && setViewChoice("outline")}>
          <DialogContent
            showCloseButton={false}
            onInteractOutside={keepOpenForToast}
            className="top-0 left-0 flex h-dvh max-h-dvh w-full max-w-none translate-x-0 translate-y-0 flex-col gap-0 rounded-none bg-background p-0 pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] data-open:animate-none sm:max-w-none"
          >
            <div className="flex items-center gap-1 border-b border-border px-2 py-1.5">
              <Button variant="ghost" size="icon" className="size-11" aria-label="Back to the outline" onClick={() => setViewChoice("outline")}>
                <ArrowLeft className="size-5" aria-hidden />
              </Button>
              <div className="min-w-0 flex-1">
                <DialogTitle className="truncate text-sm font-semibold leading-tight">{map.subject}</DialogTitle>
                <DialogDescription role="status" className="truncate text-xs">
                  {status}
                </DialogDescription>
              </div>
              <Button variant="ghost" size="icon" className="size-11" aria-label="Collapse all branches" onClick={collapseAll}>
                <ChevronsDownUp className="size-5" aria-hidden />
              </Button>
              <Button variant="ghost" size="icon" className="size-11" aria-label="Expand all branches" onClick={expandAll}>
                <ChevronsUpDown className="size-5" aria-hidden />
              </Button>
              <Button variant="outline" size="icon" className="size-11" aria-label="Map overview" onClick={() => setSheetOverview(true)}>
                <PanelRight className="size-5" aria-hidden />
              </Button>
            </div>
            {(conflict || failed) && <div className="max-h-[45dvh] overflow-y-auto p-2">{saveAlerts}</div>}
            {focusChain && focusChain.length > 1 && (
              <div className="flex items-center justify-between gap-2 border-b border-border px-3">
                <p className="min-w-0 truncate text-sm">
                  <span className="text-muted-foreground">Showing only:</span> {focusChain[focusChain.length - 1].title}
                </p>
                <Button variant="ghost" className="h-11 shrink-0" onClick={() => setFocusId(null)}>
                  Whole map
                </Button>
              </div>
            )}
            {picking && <div className="px-2 pt-2">{selectionBar}</div>}
            {canvas("min-h-0 flex-1 rounded-none border-0 [&_[class*=controls]>button]:size-11! [&_[class*=controls]_svg]:max-h-4! [&_[class*=controls]_svg]:max-w-4!")}
          </DialogContent>
        </Dialog>
      )}

      {phone && (
        <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
          <SheetContent side="bottom" className={cn(PHONE_SHEET, "max-h-[85dvh] gap-1 pt-4")}
            onCloseAutoFocus={(event) => {
              if (!renameAfterClose) return;
              setRenameAfterClose(false);
              event.preventDefault();
              setRenaming(true);
            }}
          >
            <SheetTitle className="min-h-9 pr-12">Map actions</SheetTitle>
            <SheetDescription className="sr-only">Rename, copy, download, expand or delete this map</SheetDescription>
            {[
              { label: "Rename map", icon: Pencil, run: () => setRenameAfterClose(true) },
              { label: "Copy outline", icon: Copy, run: copyMap },
              { label: "Download", icon: Download, run: downloadMap },
              ...(nudged ? [{ label: "Tidy up layout", icon: Wand2, run: editor.tidy }] : []),
              { label: "Expand all branches", icon: ChevronsUpDown, run: expandAll },
              { label: "Collapse all branches", icon: ChevronsDownUp, run: collapseAll },
            ].map(({ label, icon: Icon, run }) => (
              <Button
                key={label}
                variant="ghost"
                className="h-12 shrink-0 justify-start gap-3"
                onClick={() => {
                  setMenuOpen(false);
                  run();
                }}
              >
                <Icon className="size-4" aria-hidden /> {label}
              </Button>
            ))}
            <Button
              variant="ghost"
              className="mt-2 h-12 shrink-0 justify-start gap-3 rounded-none border-t-border text-destructive hover:text-destructive"
              disabled={isDeleting}
              onClick={() => {
                setMenuOpen(false);
                deleteWholeMap();
              }}
            >
              <Trash2 className="size-4" aria-hidden /> {isDeleting ? "Deleting…" : "Delete map"}
            </Button>
          </SheetContent>
        </Sheet>
      )}

      {!wide && (
        <Sheet
          open={controller !== null || sheetOverview || (showSelection && selectionOpen)}
          onOpenChange={(open) => {
            if (open) return;
            setSelectedId(null);
            setSheetOverview(false);
            setSelectionOpen(false);
          }}
        >
          <SheetContent
            // Tapping a toast's Undo must not close the sheet.
            onInteractOutside={keepOpenForToast}
            side={phone ? "bottom" : "right"}
            className={
              phone
                ? cn(PHONE_SHEET, "pt-12 data-[side=bottom]:h-[90dvh]")
                : "w-full overflow-y-auto px-4 pb-8 pt-12 data-[side=right]:w-full data-[side=right]:sm:max-w-md"
            }
          >
            <SheetTitle className="sr-only">{controller ? controller.node.title : showSelection ? "Selected points" : "Map overview"}</SheetTitle>
            <SheetDescription className="sr-only">Tools for this {controller ? "point" : showSelection ? "selection" : "map"}</SheetDescription>
            {panel}
          </SheetContent>
        </Sheet>
      )}

      <ConfirmDialog request={editor.confirmation} onClose={() => editor.confirm(null)} />
    </div>
  );
}
