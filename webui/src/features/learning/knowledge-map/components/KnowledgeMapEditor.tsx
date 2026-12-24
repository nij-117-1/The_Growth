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
import { ArrowLeft, ChevronsDownUp, ChevronsUpDown, Copy, Download, Ellipsis, PanelRight, Pencil, Search, Trash2 } from "lucide-react";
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
      collapsed={collapsed}
      onToggleCollapse={toggle}
      followSelection
      className={className}
    />
  );

  return (
    <div className="space-y-3">
      <SetPageTitle title={map.subject} />
      <Link
        href="/learning/knowledge-map"
        className="inline-flex min-h-11 items-center gap-1 rounded-md text-sm max-md:pr-3 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:min-h-0"
      >
        <ArrowLeft className="size-4" aria-hidden /> All maps
      </Link>

      {!fullScreenMap && saveAlerts}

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
        {!wide && (
          <Button variant="outline" className="h-11 gap-2" onClick={() => setSheetOverview(true)}>
            <PanelRight className="size-4" aria-hidden /> <span className="max-[360px]:sr-only">Overview</span>
          </Button>
        )}
        {phone && (
          <Button variant="outline" size="icon" className="size-11" aria-label="More map actions" aria-haspopup="dialog" onClick={() => setMenuOpen(true)}>
            <Ellipsis className="size-5" aria-hidden />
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

      <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,26rem)]">
        <div className="min-w-0">
          {view === "map" && !phone ? (
            canvas("h-[72dvh] min-h-[420px]")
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
          open={controller !== null || sheetOverview}
          onOpenChange={(open) => {
            if (open) return;
            setSelectedId(null);
            setSheetOverview(false);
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
