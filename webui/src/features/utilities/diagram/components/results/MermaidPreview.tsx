// src/features/utilities/diagram/components/results/MermaidPreview.tsx
/**
 * Renders Mermaid diagram code into an interactive preview: drag to pan,
 * scroll wheel / buttons to zoom, plus PNG and SVG download buttons.
 * Rendered fully client-side via the `mermaid` package.
 */
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Expand, ImageDown, Loader2, Maximize2, Minus, Plus, FileDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { explainMermaidError, stripCodeFence } from "../../lib/code";
import { RenderError } from "./RenderError";

const MIN_SCALE = 0.1;
const MAX_SCALE = 5;
/** Phones and tablets: a wide diagram opens at least this large and is panned, not shrunk to fit. */
const MIN_READABLE_SCALE = 0.6;

let mermaidInitialized = false;

async function getMermaid() {
  const mermaid = (await import("mermaid")).default;
  if (!mermaidInitialized) {
    mermaid.initialize({
      startOnLoad: false,
      // Code is AI-generated or pasted, so it is untrusted. "strict" keeps Mermaid's
      // sanitizer on and blocks script-capable labels and click handlers.
      securityLevel: "strict",
      theme: "default",
      // Without this, a failed render leaves Mermaid's error graphic at the bottom of the page.
      suppressErrorRendering: true,
    });
    mermaidInitialized = true;
  }
  return mermaid;
}

const clamp = (value: number) => Math.min(MAX_SCALE, Math.max(MIN_SCALE, value));

const stamp = () => new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");

function download(href: string, filename: string) {
  const anchor = document.createElement("a");
  anchor.href = href;
  anchor.download = filename;
  anchor.click();
}

/** The drawing as a standalone SVG file, sized and on white. */
function svgFile(svg: SVGSVGElement) {
  const { x, y, width, height } = svg.viewBox.baseVal;
  const copy = svg.cloneNode(true) as SVGSVGElement;
  const background = document.createElementNS("http://www.w3.org/2000/svg", "rect");
  for (const [name, value] of Object.entries({ x, y, width, height, fill: "#ffffff" })) {
    background.setAttribute(name, String(value));
  }
  copy.insertBefore(background, copy.firstChild);
  return { width, height, xml: new XMLSerializer().serializeToString(copy) };
}

interface RenderState {
  code: string;
  status: "ready" | "error";
  error?: string;
}

interface ViewState {
  x: number;
  y: number;
  scale: number;
}

interface MermaidPreviewProps {
  code: string;
  /** Ask the model to repair code that failed with this error. */
  onFix?: (error: string) => void;
  busy: boolean;
  /** Inside a scrolling list: a shorter box. */
  compact?: boolean;
  /** Inside the enlarged dialog: fills the space it is given. */
  fill?: boolean;
  /** Name for the enlarged dialog. */
  title?: string;
}

export function MermaidPreview({ code, onFix, busy, compact = false, fill = false, title = "Diagram" }: MermaidPreviewProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const svgContainerRef = useRef<HTMLDivElement>(null);
  const renderCounter = useRef(0);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const panStart = useRef<{ x: number; y: number; vx: number; vy: number } | null>(null);

  const [renderState, setRenderState] = useState<RenderState>({ code: "", status: "ready" });
  const [view, setView] = useState<ViewState>({ x: 0, y: 0, scale: 1 });
  const [exportError, setExportError] = useState(false);
  const [enlarged, setEnlarged] = useState(false);
  // The wheel handler reads the latest zoom without re-attaching on every change.
  const viewRef = useRef(view);
  useEffect(() => {
    viewRef.current = view;
  }, [view]);

  const fitView = useCallback((whole = false) => {
    const viewport = viewportRef.current;
    const svg = svgContainerRef.current?.querySelector("svg");
    // A hidden panel has no size yet; the resize observer fits it when it shows.
    if (!viewport?.clientWidth || !svg) return;

    const viewBox = svg.viewBox.baseVal;
    const svgWidth = viewBox && viewBox.width > 0 ? viewBox.width : svg.clientWidth;
    const svgHeight = viewBox && viewBox.height > 0 ? viewBox.height : svg.clientHeight;
    if (!svgWidth || !svgHeight) return;

    const pad = 24;
    const fit = clamp(Math.min((viewport.clientWidth - pad * 2) / svgWidth, (viewport.clientHeight - pad * 2) / svgHeight));
    const small = !whole && window.matchMedia("(max-width: 1023.98px)").matches;
    const scale = small ? Math.max(fit, MIN_READABLE_SCALE) : fit;
    // Centred when it fits; otherwise start at the left or top edge.
    const place = (space: number, size: number) => (size > space ? pad : (space - size) / 2);
    setView({
      scale,
      x: place(viewport.clientWidth, svgWidth * scale),
      y: place(viewport.clientHeight, svgHeight * scale),
    });
  }, []);

  useEffect(() => {
    let cancelled = false;
    const container = svgContainerRef.current;
    if (container) container.innerHTML = "";
    if (!code.trim()) return;

    (async () => {
      try {
        const mermaid = await getMermaid();
        renderCounter.current += 1;
        const { svg } = await mermaid.render(`mermaid-diagram-${renderCounter.current}`, stripCodeFence(code));
        if (cancelled) return;
        const target = svgContainerRef.current;
        if (target) {
          target.innerHTML = svg;
          // Mermaid sizes the SVG to its parent. Use the drawing's own size so zoom is exact.
          const element = target.querySelector("svg");
          const box = element?.viewBox.baseVal;
          if (element && box?.width) {
            element.setAttribute("width", String(box.width));
            element.setAttribute("height", String(box.height));
            element.style.maxWidth = "none";
          }
        }
        fitView();
        setRenderState({ code, status: "ready" });
      } catch (err) {
        if (cancelled) return;
        setRenderState({
          code,
          status: "error",
          error: err instanceof Error ? err.message : String(err),
        });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [code, fitView]);

  const zoomAt = useCallback((px: number, py: number, factor: number) => {
    setView((prev) => {
      const scale = clamp(prev.scale * factor);
      const k = scale / prev.scale;
      return {
        scale,
        x: px - (px - prev.x) * k,
        y: py - (py - prev.y) * k,
      };
    });
  }, []);

  const zoomIn = useCallback(() => {
    const viewport = viewportRef.current;
    const rect = viewport?.getBoundingClientRect();
    zoomAt(rect ? rect.width / 2 : 0, rect ? rect.height / 2 : 0, 1.25);
  }, [zoomAt]);

  const zoomOut = useCallback(() => {
    const viewport = viewportRef.current;
    const rect = viewport?.getBoundingClientRect();
    zoomAt(rect ? rect.width / 2 : 0, rect ? rect.height / 2 : 0, 0.8);
  }, [zoomAt]);

  // Refit when the panel appears (phones) or changes width.
  useEffect(() => {
    const el = viewportRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => fitView());
    observer.observe(el);
    return () => observer.disconnect();
  }, [fitView]);

  // Scroll wheel zooms around the pointer. At the zoom limit the wheel is left alone,
  // so a page or chat list behind the diagram can still scroll.
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const onWheel = (event: WheelEvent) => {
      if (!event.deltaY) return;
      const factor = event.deltaY < 0 ? 1.15 : 0.87;
      if (clamp(viewRef.current.scale * factor) === viewRef.current.scale) return;
      event.preventDefault();
      const rect = el.getBoundingClientRect();
      zoomAt(event.clientX - rect.left, event.clientY - rect.top, factor);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zoomAt]);

  const startPan = (x: number, y: number) => {
    panStart.current = { x, y, vx: view.x, vy: view.y };
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    event.currentTarget.setPointerCapture(event.pointerId);
    if (pointers.current.size === 1) startPan(event.clientX, event.clientY);
    else panStart.current = null;
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const previous = pointers.current.get(event.pointerId);
    if (!previous) return;
    const next = { x: event.clientX, y: event.clientY };
    pointers.current.set(event.pointerId, next);

    // Two fingers: zoom around their midpoint and move with it.
    if (pointers.current.size === 2) {
      const other = [...pointers.current].find(([id]) => id !== event.pointerId)![1];
      const before = Math.hypot(previous.x - other.x, previous.y - other.y);
      const after = Math.hypot(next.x - other.x, next.y - other.y);
      const rect = event.currentTarget.getBoundingClientRect();
      setView((prev) => ({ ...prev, x: prev.x + (next.x - previous.x) / 2, y: prev.y + (next.y - previous.y) / 2 }));
      if (before) zoomAt((next.x + other.x) / 2 - rect.left, (next.y + other.y) / 2 - rect.top, after / before);
      return;
    }

    const start = panStart.current;
    if (!start) return;
    setView((prev) => ({ ...prev, x: start.vx + (next.x - start.x), y: start.vy + (next.y - start.y) }));
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    pointers.current.delete(event.pointerId);
    const [rest] = pointers.current.values();
    if (rest && pointers.current.size === 1) startPan(rest.x, rest.y);
    else panStart.current = null;
    event.currentTarget.releasePointerCapture(event.pointerId);
  };

  const downloadSvg = () => {
    const svg = svgContainerRef.current?.querySelector("svg");
    if (!svg) return;
    const url = URL.createObjectURL(new Blob([svgFile(svg).xml], { type: "image/svg+xml" }));
    download(url, `diagram-${stamp()}.svg`);
    URL.revokeObjectURL(url);
  };

  const downloadPng = () => {
    const svg = svgContainerRef.current?.querySelector("svg");
    if (!svg) return;
    const { width, height, xml } = svgFile(svg);
    const image = new Image();
    image.onload = () => {
      // Browsers refuse very large canvases.
      const scale = Math.min(2, 8000 / Math.max(width, height));
      const canvas = document.createElement("canvas");
      canvas.width = width * scale;
      canvas.height = height * scale;
      canvas.getContext("2d")?.drawImage(image, 0, 0, canvas.width, canvas.height);
      try {
        download(canvas.toDataURL("image/png"), `diagram-${stamp()}.png`);
        setExportError(false);
      } catch {
        setExportError(true);
      }
    };
    image.onerror = () => setExportError(true);
    // A data URL (not a blob URL) keeps the canvas readable.
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(xml)}`;
  };

  const status =
    renderState.code === code
      ? renderState.status
      : code.trim()
        ? "rendering"
        : "idle";

  return (
    <div className={cn(fill ? "flex min-h-0 flex-1 flex-col gap-2" : "space-y-2")}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <Button variant="outline" size="icon" className="size-11 lg:size-8" onClick={zoomOut} disabled={status !== "ready"} aria-label="Zoom out">
            <Minus className="h-3.5 w-3.5" />
          </Button>
          <span className="w-12 text-center text-xs tabular-nums text-muted-foreground max-sm:hidden">
            {Math.round(view.scale * 100)}%
          </span>
          <Button variant="outline" size="icon" className="size-11 lg:size-8" onClick={zoomIn} disabled={status !== "ready"} aria-label="Zoom in">
            <Plus className="h-3.5 w-3.5" />
          </Button>
          <Button variant="outline" size="icon" className="size-11 lg:size-8" onClick={() => fitView(true)} disabled={status !== "ready"} aria-label="Fit to view">
            <Maximize2 className="h-3.5 w-3.5" />
          </Button>
        </div>
        <div className="flex items-center gap-2">
          {!fill && (
            <Button variant="outline" size="icon" className="size-11 lg:size-8" onClick={() => setEnlarged(true)} disabled={status !== "ready"} aria-label="Open larger view">
              <Expand className="h-3.5 w-3.5" />
            </Button>
          )}
          <Button variant="outline" size="sm" className="h-11 min-w-11 gap-1.5 max-sm:px-2 lg:h-8 lg:min-w-0" onClick={downloadPng} disabled={status !== "ready"}>
            <ImageDown className="h-3.5 w-3.5 max-sm:hidden" />
            PNG
          </Button>
          <Button variant="outline" size="sm" className="h-11 min-w-11 gap-1.5 max-sm:px-2 lg:h-8 lg:min-w-0" onClick={downloadSvg} disabled={status !== "ready"}>
            <FileDown className="h-3.5 w-3.5 max-sm:hidden" />
            SVG
          </Button>
        </div>
      </div>

      {exportError && (
        <p role="alert" className="text-sm text-destructive">
          The PNG could not be made in this browser. Download the SVG instead.
        </p>
      )}

      {status === "error" && (
        <RenderError
          {...explainMermaidError(renderState.error ?? "", stripCodeFence(code))}
          detail={renderState.error ?? ""}
          onFix={onFix && (() => onFix(renderState.error ?? ""))}
          busy={busy}
        />
      )}

      <div
        ref={viewportRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={cn(
          "relative w-full touch-none select-none overflow-hidden rounded-lg border border-border bg-white",
          fill ? "min-h-0 flex-1" : compact ? "h-72" : "h-[min(360px,70svh)] sm:h-[min(480px,70svh)] lg:h-[480px]",
          status === "ready" && "cursor-grab active:cursor-grabbing",
          status === "error" && "hidden"
        )}
      >
        <div
          className="absolute top-0 left-0"
          style={{
            transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})`,
            transformOrigin: "0 0",
          }}
        >
          <div ref={svgContainerRef} className="[&_svg]:max-w-none" />
        </div>

        {status === "rendering" && (
          <div role="status" className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-zinc-500">
            <Loader2 className="h-6 w-6 motion-safe:animate-spin" />
            <p className="text-sm">Rendering diagram…</p>
          </div>
        )}

        {status === "idle" && (
          <div className="absolute inset-0 flex items-center justify-center">
            <p className="text-sm text-zinc-500">Nothing to render yet.</p>
          </div>
        )}

      </div>

      {!fill && (
        <Dialog open={enlarged} onOpenChange={setEnlarged}>
          <DialogContent className="h-[92dvh] max-w-[min(96vw,1400px)] grid-rows-[auto_minmax(0,1fr)] sm:max-w-[min(96vw,1400px)]">
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription className="sr-only">Scroll or use the buttons to zoom. Drag to move the diagram.</DialogDescription>
            <MermaidPreview code={code} onFix={onFix} busy={busy} fill title={title} />
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
