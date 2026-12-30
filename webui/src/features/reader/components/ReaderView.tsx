"use client";

/**
 * The full-screen reader. Pages are laid out by calculation and only those near
 * the screen are drawn. An "anchor" (a point on a page) is kept still whenever
 * the layout changes, which covers resume, zoom and rotation alike.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { toast } from "sonner";
import { v4 as uuid } from "uuid";
import {
  ArrowLeft, BookOpen, Copy, Download, Eraser, Highlighter, List, MessageSquarePlus, Minus, PenLine,
  Plus, Search, Sparkles, StickyNote, Strikethrough, Trash2, Underline, Undo2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { saveProgress } from "../actions/reader";
import { chapterAt, type Heading } from "../lib/ask";
import { clamp, compareMarks, hitMark, layoutPages, markTop, pageIndexAt, stackCards } from "../lib/geometry";
import { readOutline } from "../lib/page-content";
import { openPdf } from "../lib/pdf-engine";
import { readSelection, type PickedText } from "../lib/selection";
import { MARK_COLORS, type DocMeta, type Mark, type MarkColor, type MarkKind } from "../types";
import { DownloadItems } from "./DownloadItems";
import { CaptureLayer, MarkShapes, colorVar, type Tool } from "./PageMarks";
import { PdfPage } from "./PdfPage";
import { ReaderPanel, type PanelTab } from "./ReaderPanel";
import { useAsk } from "./useAsk";
import { useMarks } from "./useMarks";
import { useZoomGestures } from "./useZoomGestures";
import "./reader.css";

const PAD_TOP = 12;
const PAD_BOTTOM = 104;
const PAD_X = 8;
const GAP = 12;
const CARD_W = 240;
const CARD_H = 84;
const WIDE = 900;

/** What a tap does with each tool, in words, for the icon buttons. */
const TOOL_HINT: Record<Tool, string> = {
  read: "Select text to highlight, underline, ask about it, or copy it.",
  pen: "Draw on the page. Pick a colour above.",
  eraser: "Tap a drawing or a mark to remove it.",
  note: "Tap the page where you want a note.",
};

interface Anchor {
  index: number;
  /** Fraction of the page, and where on screen that point sits. */
  fx: number;
  fy: number;
  sx: number | null;
  sy: number;
}

type Load =
  | { state: "loading" }
  | { state: "password"; wrong: boolean; submit: (password: string) => void }
  | { state: "error"; message: string }
  | { state: "ready"; pdf: PDFDocumentProxy; aspects: number[] };

function newMark(page: number, kind: MarkKind, color: MarkColor, extra: Partial<Mark>): Mark {
  return { id: uuid(), page, kind, color, rects: [], points: [], text: "", comment: "", createdAt: Date.now(), ...extra };
}

// Adopted design (design-lab, 2026-12-30). Differs on purpose: each tool shows a plain sentence saying what a tap
// does, because the tool buttons are icons, and the marks and contents panels show an example when empty.
export function ReaderView({ doc, initialMarks }: { doc: DocMeta; initialMarks: Mark[] }) {
  const [load, setLoad] = useState<Load>({ state: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [zoom, setZoom] = useState(1);
  const [range, setRange] = useState<[number, number]>([0, 0]);
  const [page, setPage] = useState(doc.page);
  const [chromeHidden, setChromeHidden] = useState(false);
  const [tool, setTool] = useState<Tool>("read");
  const [color, setColor] = useState<MarkColor>("yellow");
  // The pen has its own colour: a yellow line is hard to see on white paper.
  const [penColor, setPenColor] = useState<MarkColor>("blue");
  const [picked, setPicked] = useState<PickedText | null>(null);
  const [editing, setEditing] = useState<{ id: string; comment: string } | null>(null);
  const [panel, setPanel] = useState<PanelTab | null>(null);
  const { marks, apply, undo, canUndo, saveState, saveError, retry, settle } = useMarks(doc.id, initialMarks);

  const root = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const anchor = useRef<Anchor>({ index: doc.page - 1, fx: 0, fy: doc.offset, sx: null, sy: PAD_TOP });
  const lastTop = useRef(0);
  const penSeen = useRef(false);
  const gesture = useRef(false);
  const measured = useRef(new Set<number>());
  const progressTimer = useRef<number | undefined>(undefined);
  const progress = useRef<{ page: number; offset: number; pages: number } | null>(null);

  // Open the file, then measure every page.
  useEffect(() => {
    let cancelled = false;
    let destroy = () => {};
    void (async () => {
      const failed = (error: unknown) => {
        console.error("[reader]", error);
        if (!cancelled) setLoad({ state: "error", message: "Part of this PDF could not be downloaded. Check your connection and try again." });
      };
      const { pdfjs, task } = await openPdf(`/api/reader/documents/${doc.id}/file`, doc.size, failed);
      if (cancelled) return void task.destroy();
      destroy = () => void task.destroy();
      task.onPassword = (submit: (password: string) => void, reason: number) => {
        setLoad({
          state: "password",
          wrong: reason === pdfjs.PasswordResponses.INCORRECT_PASSWORD,
          submit: (password) => {
            setLoad({ state: "loading" });
            submit(password);
          },
        });
      };
      const pdf = await task.promise;
      // Page sizes are assumed to match page 1 until a page comes near the screen, so
      // that opening a large file does not download all of it just to measure it.
      const view = (await pdf.getPage(1)).getViewport({ scale: 1 });
      if (cancelled) return;
      measured.current = new Set([0]);
      setLoad({ state: "ready", pdf, aspects: new Array<number>(pdf.numPages).fill(view.height / view.width) });
    })().catch((error: unknown) => {
      console.error("[reader]", error);
      if (!cancelled) setLoad({ state: "error", message: "This PDF could not be opened. It may be damaged, or the connection dropped." });
    });
    return () => {
      cancelled = true;
      destroy();
    };
  }, [doc.id, doc.size, attempt]);

  // Measure pages as they come near. The anchor keeps the view still if a size differs.
  const pdf = load.state === "ready" ? load.pdf : null;

  const [outline, setOutline] = useState<Heading[] | null>(null);
  useEffect(() => {
    if (!pdf) return;
    let live = true;
    void readOutline(pdf).then((list) => live && setOutline(list), () => live && setOutline([]));
    return () => {
      live = false;
    };
  }, [pdf]);
  const chapter = useMemo(() => (pdf && outline ? chapterAt(outline, page, pdf.numPages) : null), [pdf, outline, page]);
  const chat = useAsk(doc.id, pdf, page, chapter, outline);
  useEffect(() => {
    if (!pdf) return;
    let cancelled = false;
    const wanted: number[] = [];
    for (let i = range[0]; i <= Math.min(range[1], pdf.numPages - 1); i++) {
      if (!measured.current.has(i)) wanted.push(i);
    }
    void Promise.all(wanted.map(async (index) => {
      const view = (await pdf.getPage(index + 1)).getViewport({ scale: 1 });
      return [index, view.height / view.width] as const;
    })).then((found) => {
      if (cancelled) return;
      for (const [index] of found) measured.current.add(index);
      setLoad((s) => {
        if (s.state !== "ready" || found.every(([i, a]) => Math.abs(s.aspects[i] - a) < 0.001)) return s;
        const next = [...s.aspects];
        for (const [i, a] of found) next[i] = a;
        return { ...s, aspects: next };
      });
    }).catch((error: unknown) => console.error("[reader] page size", error));
    return () => {
      cancelled = true;
    };
  }, [pdf, range]);

  // The navbar is covered by the reader, so take it out of the tab order too.
  useEffect(() => {
    const header = document.querySelector("header");
    header?.setAttribute("inert", "");
    return () => header?.removeAttribute("inert");
  }, []);

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const aspects = load.state === "ready" ? load.aspects : null;
  const wide = size.w >= WIDE;
  const margin = wide ? CARD_W + 24 : 0;
  const pageWidth = Math.round(Math.max(120, Math.min(size.w - PAD_X * 2 - margin, 860)) * zoom);
  const layout = useMemo(() => layoutPages(aspects ?? [], pageWidth, GAP, PAD_TOP, PAD_BOTTOM), [aspects, pageWidth]);
  const contentWidth = Math.max(size.w, pageWidth + margin + PAD_X * 2);
  const pageLeft = Math.max(PAD_X, (contentWidth - pageWidth - margin) / 2);
  const ready = Boolean(aspects) && size.w > 0;

  const onScroll = useCallback(() => {
    const el = scroller.current;
    if (!el || !layout.tops.length) return;
    const top = el.scrollTop;
    const index = pageIndexAt(layout, top + PAD_TOP + 1);
    const fy = clamp((top + PAD_TOP - layout.tops[index]) / layout.heights[index]);
    anchor.current = { index, fx: 0, fy, sx: null, sy: PAD_TOP };
    const first = Math.max(0, pageIndexAt(layout, top) - 1);
    const last = Math.min(layout.tops.length - 1, pageIndexAt(layout, top + el.clientHeight) + 1);
    setRange((r) => (r[0] === first && r[1] === last ? r : [first, last]));
    const current = pageIndexAt(layout, top + el.clientHeight / 2);
    setPage(current + 1);
    if (Math.abs(top - lastTop.current) > 12) {
      setChromeHidden(top > lastTop.current && top > PAD_TOP);
      lastTop.current = top;
    }
    window.clearTimeout(progressTimer.current);
    progress.current = { page: index + 1, offset: fy, pages: layout.tops.length };
    progressTimer.current = window.setTimeout(() => {
      if (progress.current) void saveProgress(doc.id, progress.current);
      progress.current = null;
    }, 1200);
  }, [layout, doc.id]);

  // Do not lose the reading position when leaving or switching apps.
  useEffect(() => {
    const flushProgress = () => {
      window.clearTimeout(progressTimer.current);
      if (progress.current) void saveProgress(doc.id, progress.current);
      progress.current = null;
    };
    document.addEventListener("visibilitychange", flushProgress);
    return () => {
      document.removeEventListener("visibilitychange", flushProgress);
      flushProgress();
    };
  }, [doc.id]);

  useLayoutEffect(() => {
    const el = scroller.current;
    if (!el || !ready) return;
    const a = anchor.current;
    const index = Math.min(a.index, layout.tops.length - 1);
    el.scrollTop = layout.tops[index] + a.fy * layout.heights[index] - a.sy;
    if (a.sx !== null) el.scrollLeft = pageLeft + a.fx * pageWidth - a.sx;
    lastTop.current = el.scrollTop;
    // Also covers the case where the position did not move, so no scroll event fires.
    const frame = requestAnimationFrame(onScroll);
    return () => cancelAnimationFrame(frame);
  }, [ready, layout, pageLeft, pageWidth, onScroll]);

  const zoomBy = useCallback((factor: number, clientX?: number, clientY?: number) => {
    const el = scroller.current;
    if (!el || !layout.tops.length) return;
    const box = el.getBoundingClientRect();
    const sx = (clientX ?? box.left + box.width / 2) - box.left;
    const sy = (clientY ?? box.top + box.height / 2) - box.top;
    const index = pageIndexAt(layout, el.scrollTop + sy);
    anchor.current = {
      index,
      fx: (el.scrollLeft + sx - pageLeft) / pageWidth,
      fy: (el.scrollTop + sy - layout.tops[index]) / layout.heights[index],
      sx,
      sy,
    };
    setZoom((z) => clamp(z * factor, 0.5, 4));
  }, [layout, pageLeft, pageWidth]);

  useZoomGestures({ scroller, content, gesture, onZoom: zoomBy });

  const jump = useCallback((number: number, y = 0) => {
    const el = scroller.current;
    const index = number - 1;
    if (!el || layout.tops[index] === undefined) return;
    el.scrollTop = layout.tops[index] + y * layout.heights[index] - (y ? el.clientHeight / 3 : PAD_TOP);
    if (!window.matchMedia("(min-width: 768px)").matches) setPanel(null);
  }, [layout]);

  // Watch the text selection. Clearing is delayed so a tap on the action bar still finds it.
  useEffect(() => {
    let timer: number | undefined;
    const onChange = () => {
      window.clearTimeout(timer);
      const collapsed = window.getSelection()?.isCollapsed ?? true;
      timer = window.setTimeout(() => {
        if (content.current) setPicked(readSelection(content.current));
      }, collapsed ? 250 : 150);
    };
    document.addEventListener("selectionchange", onChange);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("selectionchange", onChange);
    };
  }, []);

  const markSelection = (kind: "highlight" | "underline" | "strike", withComment = false) => {
    if (!picked) return;
    const created = picked.pages.map((p) => newMark(p.page, kind, color, { rects: p.rects, text: picked.text }));
    apply(created.map((mark) => ({ type: "put", mark })));
    window.getSelection()?.removeAllRanges();
    setPicked(null);
    if (withComment) setEditing({ id: created[0].id, comment: "" });
  };

  const askSelection = () => {
    if (!picked) return;
    chat.setQuote({ text: picked.text, page: picked.pages[0].page });
    window.getSelection()?.removeAllRanges();
    setPicked(null);
    setPanel("ask");
  };

  const openMark = (mark: Mark) => setEditing({ id: mark.id, comment: mark.comment });
  const deleteMark = (mark: Mark) => {
    apply([{ type: "delete", id: mark.id }]);
    toast("Mark deleted", { action: { label: "Undo", onClick: undo } });
  };

  const editingMark = editing ? marks.find((mark) => mark.id === editing.id) : undefined;
  const closeEditor = () => {
    if (editing && editingMark) {
      const comment = editing.comment.trim();
      // A note with nothing written in it is not worth keeping.
      if (editingMark.kind === "note" && !comment) apply([{ type: "delete", id: editingMark.id }]);
      else if (comment !== editingMark.comment) apply([{ type: "put", mark: { ...editingMark, comment } }]);
    }
    setEditing(null);
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (target.closest("input, textarea, [role=dialog]")) return;
      const mod = event.ctrlKey || event.metaKey;
      if (mod && event.key === "z") undo();
      else if (mod && event.key === "f") setPanel("search");
      else if (mod && (event.key === "=" || event.key === "+")) zoomBy(1.2);
      else if (mod && event.key === "-") zoomBy(1 / 1.2);
      else if (mod && event.key === "0") zoomBy(1 / zoom);
      else if (event.key === "Escape") setTool("read");
      else return;
      event.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, zoomBy, zoom]);

  const byPage = useMemo(() => {
    const map = new Map<number, Mark[]>();
    for (const mark of [...marks].sort(compareMarks)) map.set(mark.page, [...(map.get(mark.page) ?? []), mark]);
    return map;
  }, [marks]);

  const panelNode = load.state === "ready" && panel && (
    <ReaderPanel pdf={load.pdf} marks={marks} outline={outline} chat={chat} tab={panel} onTab={setPanel} onJump={jump}
      onOpenMark={(mark) => {
        jump(mark.page, markTop(mark));
        openMark(mark);
      }}
      onDeleteMark={deleteMark} />
  );

  const bar = "pointer-events-auto flex items-center gap-1 rounded-xl border border-border bg-popover p-1 text-popover-foreground shadow-lg";
  const hidden = chromeHidden && tool === "read" && !picked && !wide;
  const toolButton = (value: Tool, label: string, Icon: typeof PenLine) => (
    <Button variant={tool === value ? "default" : "ghost"} size="icon" className="size-11" aria-label={label} title={label}
      aria-pressed={tool === value} onClick={() => setTool(value)}>
      <Icon className="size-5" />
    </Button>
  );
  const swatches = (selected: MarkColor, onPick: (c: MarkColor) => void) =>
    MARK_COLORS.map((c) => (
      <button key={c} type="button" aria-label={`${c} colour`} aria-pressed={selected === c} onClick={() => onPick(c)}
        className="flex size-11 items-center justify-center rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <span className={cn("size-6 rounded-full border border-border", selected === c && "ring-2 ring-foreground ring-offset-2 ring-offset-popover")}
          style={{ background: colorVar(c) }} />
      </button>
    ));

  return (
    <div ref={root} className="margin-reader fixed inset-0 z-50 flex flex-col bg-muted pt-[env(safe-area-inset-top)]">
      <div className="flex h-14 shrink-0 items-center gap-1 border-b border-border bg-background px-2">
        <Button asChild variant="ghost" size="icon" className="size-11">
          <Link href="/learn/reader" aria-label="Back to library"><ArrowLeft className="size-5" /></Link>
        </Button>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-sm font-semibold">{doc.title}</h1>
          <p className="truncate text-xs text-muted-foreground" role="status">
            {aspects ? `Page ${page} of ${aspects.length} · ` : ""}
            {saveState === "saved" ? "Saved" : saveState === "saving" ? "Saving..." : (
              <button type="button" className="font-medium text-destructive underline" onClick={() => void retry()}>
                Not saved: {saveError} Retry
              </button>
            )}
          </p>
        </div>
        <Button variant="ghost" size="icon" className="hidden size-11 sm:inline-flex" aria-label="Zoom out" onClick={() => zoomBy(1 / 1.2)}><Minus className="size-5" /></Button>
        <button type="button" className="hidden h-11 min-w-14 rounded-md text-sm hover:bg-accent sm:block" aria-label="Fit page to width" onClick={() => zoomBy(1 / zoom)}>
          {Math.round(zoom * 100)}%
        </button>
        <Button variant="ghost" size="icon" className="hidden size-11 sm:inline-flex" aria-label="Zoom in" onClick={() => zoomBy(1.2)}><Plus className="size-5" /></Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="size-11" aria-label="Download" title="Download"><Download className="size-5" /></Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="z-[60]">
            <DownloadItems id={doc.id} title={doc.title} before={settle} />
          </DropdownMenuContent>
        </DropdownMenu>
        <Button variant="ghost" size="icon" className="size-11" aria-label="Ask about this PDF" title="Ask" onClick={() => setPanel("ask")}><Sparkles className="size-5" /></Button>
        <Button variant="ghost" size="icon" className="size-11" aria-label="Search in document" onClick={() => setPanel("search")}><Search className="size-5" /></Button>
        <Button variant="ghost" size="icon" className="size-11" aria-label="Contents and marks" aria-pressed={panel !== null} onClick={() => setPanel(panel ? null : "marks")}><List className="size-5" /></Button>
      </div>

      <div className="flex min-h-0 flex-1">
        {panelNode && <aside className={cn("hidden shrink-0 border-r border-border bg-background md:block", panel === "ask" ? "w-96" : "w-80")}>{panelNode}</aside>}

        <div className="relative min-w-0 flex-1">
          <div ref={scroller} onScroll={onScroll} tabIndex={0} aria-label="Document pages"
            className="absolute inset-0 overflow-auto overscroll-contain outline-none [touch-action:pan-x_pan-y]">
            <div ref={content} className="relative" style={{ width: ready ? contentWidth : "100%", height: ready ? layout.total : "100%" }}
              onClick={(event) => {
                setChromeHidden(false);
                if (tool !== "read" || !window.getSelection()?.isCollapsed) return;
                const pageEl = (event.target as HTMLElement).closest<HTMLElement>(".textLayer")?.closest<HTMLElement>("[data-page]");
                if (!pageEl) return;
                const box = pageEl.getBoundingClientRect();
                const number = Number(pageEl.dataset.page);
                const x = (event.clientX - box.left) / box.width;
                const y = (event.clientY - box.top) / box.height;
                const found = byPage.get(number)?.findLast((m) => m.kind !== "note" && hitMark(m, x, y, box.height / box.width));
                if (found) openMark(found);
              }}>
              {ready && load.state === "ready" && Array.from({ length: Math.max(0, range[1] - range[0] + 1) }, (_, k) => range[0] + k).map((index) => {
                if (index >= layout.tops.length) return null;
                const number = index + 1;
                const height = layout.heights[index];
                const aspect = load.aspects[index];
                const pageMarks = byPage.get(number) ?? [];
                const annotated = pageMarks.filter((m) => m.kind === "note" || m.comment);
                const tops = stackCards(annotated.map((m) => markTop(m) * height), CARD_H, 8);
                return (
                  <div key={number} data-page={number} className="absolute" style={{ top: layout.tops[index], left: pageLeft }}>
                    <PdfPage pdf={load.pdf} number={number} width={pageWidth} height={height}
                      under={<MarkShapes marks={pageMarks} aspect={aspect} />}
                      over={tool !== "read" ? (
                        <CaptureLayer tool={tool} color={penColor} marks={pageMarks} aspect={aspect} penSeenRef={penSeen} gestureRef={gesture}
                          onStroke={(points) => apply([{ type: "put", mark: newMark(number, "ink", penColor, { points }) }])}
                          onErase={(mark) => apply([{ type: "delete", id: mark.id }])}
                          onNote={(x, y) => {
                            const mark = newMark(number, "note", color, { rects: [{ x, y, w: 0, h: 0 }] });
                            apply([{ type: "put", mark }]);
                            setTool("read");
                            openMark(mark);
                          }}
                          onPan={(dx, dy) => scroller.current?.scrollBy(dx, dy)} />
                      ) : undefined} />
                    {annotated.map((mark, i) => wide ? (
                      <button key={mark.id} type="button" onClick={() => openMark(mark)}
                        className="absolute overflow-hidden rounded-md border border-border border-l-4 bg-card p-2 text-left text-xs text-card-foreground shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        style={{ left: pageWidth + 16, top: tops[i], width: CARD_W, height: CARD_H, borderLeftColor: colorVar(mark.color) }}>
                        {mark.text && <span className="block truncate text-muted-foreground">{mark.text}</span>}
                        <span className="line-clamp-3 text-sm">{mark.comment || "Empty note"}</span>
                      </button>
                    ) : (
                      // Narrow screens: a dot on the page edge that opens the note.
                      <button key={mark.id} type="button" onClick={() => openMark(mark)} aria-label={`Open note on page ${number}`}
                        className="absolute z-20 flex size-11 items-center justify-center" style={{ right: -PAD_X, top: markTop(mark) * height - 16 }}>
                        <span className="size-4 rounded-full border-2 border-background shadow" style={{ background: colorVar(mark.color) }} />
                      </button>
                    ))}
                    {pageMarks.filter((m) => m.kind === "note").map((mark) => (
                      <StickyNote key={mark.id} aria-hidden="true" className="pointer-events-none absolute size-5 text-black drop-shadow"
                        style={{ left: mark.rects[0].x * pageWidth - 10, top: mark.rects[0].y * height - 10, fill: colorVar(mark.color) }} />
                    ))}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Where your marks are across the whole document. */}
          {ready && marks.length > 0 && (
            <div className="pointer-events-none absolute top-16 right-0 bottom-24 hidden w-3 md:block">
              {marks.map((mark) => (
                <button key={mark.id} type="button" tabIndex={-1} aria-hidden="true" onClick={() => jump(mark.page, markTop(mark))}
                  className="pointer-events-auto absolute right-0.5 h-1.5 w-2.5 rounded-sm"
                  style={{ top: `${((mark.page - 1 + markTop(mark)) / layout.tops.length) * 100}%`, background: colorVar(mark.color) }} />
              ))}
            </div>
          )}

          {load.state !== "ready" && (
            <div className="absolute inset-0 flex items-center justify-center p-6 text-center">
              {load.state === "loading" && (
                <p role="status" className="text-sm text-muted-foreground">
                  <BookOpen className="mx-auto mb-2 size-8" aria-hidden="true" />
                  Opening...
                </p>
              )}
              {load.state === "error" && (
                <div role="alert" className="space-y-3">
                  <p className="text-sm">{load.message}</p>
                  <Button className="h-11" onClick={() => { setLoad({ state: "loading" }); setAttempt((n) => n + 1); }}>Try again</Button>
                </div>
              )}
              {load.state === "password" && (
                <form className="w-full max-w-xs space-y-3" onSubmit={(event) => {
                  event.preventDefault();
                  load.submit(String(new FormData(event.currentTarget).get("password") ?? ""));
                }}>
                  <label htmlFor="pdf-password" className="block text-sm font-medium">This PDF is locked. Enter its password.</label>
                  <Input id="pdf-password" name="password" type="password" autoFocus required className="h-11 text-base" />
                  {load.wrong && <p role="alert" className="text-sm text-destructive">That password did not work.</p>}
                  <Button type="submit" className="h-11 w-full">Open</Button>
                </form>
              )}
            </div>
          )}

          {ready && (
            <div className={cn("pointer-events-none absolute inset-x-0 bottom-0 z-30 flex flex-col items-center gap-2 px-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] transition-transform motion-reduce:transition-none",
              hidden && "translate-y-full")}>
              {picked ? (
                // Keeping the pointer from taking focus keeps the text selected.
                <div className={cn(bar, "flex-wrap justify-center")} role="toolbar" aria-label="Selected text" onPointerDown={(e) => e.preventDefault()}>
                  <div className="flex">{swatches(color, setColor)}</div>
                  <div className="flex">
                    <Button variant="secondary" className="h-11" onClick={askSelection}><Sparkles className="size-5" /> Ask</Button>
                    <Button variant="ghost" size="icon" className="size-11" aria-label="Highlight" title="Highlight" onClick={() => markSelection("highlight")}><Highlighter className="size-5" /></Button>
                    <Button variant="ghost" size="icon" className="size-11" aria-label="Underline" title="Underline" onClick={() => markSelection("underline")}><Underline className="size-5" /></Button>
                    <Button variant="ghost" size="icon" className="size-11" aria-label="Strikethrough" title="Strikethrough" onClick={() => markSelection("strike")}><Strikethrough className="size-5" /></Button>
                    <Button variant="ghost" size="icon" className="size-11" aria-label="Highlight and comment" title="Comment" onClick={() => markSelection("highlight", true)}><MessageSquarePlus className="size-5" /></Button>
                    <Button variant="ghost" size="icon" className="size-11" aria-label="Copy text" title="Copy"
                      onClick={() => void navigator.clipboard?.writeText(picked.text).then(() => toast.success("Copied"), () => toast.error("Could not copy."))}>
                      <Copy className="size-5" />
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  {tool === "pen" && <div className={bar} role="toolbar" aria-label="Pen colour">{swatches(penColor, setPenColor)}</div>}
                  <p className="max-w-md rounded-md bg-popover/95 px-3 py-1.5 text-center text-xs text-popover-foreground shadow" aria-live="polite">
                    {TOOL_HINT[tool]}
                  </p>
                  <div className={bar} role="toolbar" aria-label="Tools">
                    {toolButton("read", "Read and select", BookOpen)}
                    {toolButton("pen", "Pen", PenLine)}
                    {toolButton("eraser", "Eraser", Eraser)}
                    {toolButton("note", "Add a note", StickyNote)}
                    <Button variant="ghost" size="icon" className="size-11" aria-label="Undo" title="Undo" disabled={!canUndo} onClick={undo}><Undo2 className="size-5" /></Button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      <PhonePanel open={Boolean(panelNode)} onClose={() => setPanel(null)}>{panelNode}</PhonePanel>

      <Sheet open={Boolean(editingMark)} onOpenChange={(open) => !open && closeEditor()}>
        <SheetContent side="bottom" className="mx-auto max-h-[85dvh] max-w-xl overflow-y-auto rounded-t-xl pb-[env(safe-area-inset-bottom)]">
          <SheetHeader>
            <SheetTitle>{editingMark?.kind === "note" ? "Note" : "Comment"} · page {editingMark?.page}</SheetTitle>
            <SheetDescription className="line-clamp-3">{editingMark?.text || "Saved when you close this."}</SheetDescription>
          </SheetHeader>
          {editing && editingMark && (
            <div className="space-y-3 px-4 pb-4">
              <Textarea aria-label="Comment" value={editing.comment} maxLength={5000} rows={4} className="text-base"
                placeholder="What do you want to remember?" onChange={(e) => setEditing({ ...editing, comment: e.target.value })} />
              <div className="flex flex-wrap items-center gap-1">
                {swatches(editingMark.color, (c) => apply([{ type: "put", mark: { ...editingMark, color: c } }]))}
                <span className="flex-1" />
                <Button variant="ghost" className="h-11 text-destructive" onClick={() => { setEditing(null); deleteMark(editingMark); }}>
                  <Trash2 className="size-4" /> Delete
                </Button>
                <Button className="h-11" onClick={closeEditor}>Done</Button>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}

/** The panel as a bottom sheet, only below the md breakpoint where there is no side column. */
function PhonePanel({ open, onClose, children }: { open: boolean; onClose: () => void; children: React.ReactNode }) {
  const [phone, setPhone] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(max-width: 767px)");
    const update = () => setPhone(query.matches);
    const frame = requestAnimationFrame(update);
    query.addEventListener("change", update);
    return () => {
      cancelAnimationFrame(frame);
      query.removeEventListener("change", update);
    };
  }, []);
  return (
    <Sheet open={open && phone} onOpenChange={(value) => !value && onClose()}>
      <SheetContent side="bottom" className="margin-reader h-[80dvh] gap-0 rounded-t-xl" aria-describedby={undefined}>
        <SheetTitle className="px-4 pt-4">This document</SheetTitle>
        {children}
      </SheetContent>
    </Sheet>
  );
}
