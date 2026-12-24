/**
 * Runs generated Chart.js code inside a sandboxed srcdoc iframe. The sandbox
 * has no allow-same-origin, so generated code cannot reach the app's cookies,
 * storage or DOM. A bridge script in the frame (see lib/document.ts) reports
 * errors, pointer and wheel input, and PNG data to this component, which owns
 * the pan/zoom viewport and the PNG / HTML downloads.
 */
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { FileDown, ImageDown, Loader2, Maximize2, Minus, Plus, RotateCcw, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { buildDocument, explainChartError } from "../../lib/document";

const MIN_SCALE = 0.1;
const MAX_SCALE = 5;

const clamp = (value: number) => Math.min(MAX_SCALE, Math.max(MIN_SCALE, value));

const stamp = () => new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");

function download(href: string, filename: string) {
  const anchor = document.createElement("a");
  anchor.href = href;
  anchor.download = filename;
  anchor.click();
}

/** Messages the frame sends. Coordinates are in the frame's own CSS pixels. */
type BridgeMessage =
  | { type: "chart-error"; message?: string }
  | { type: "chart-wheel"; x: number; y: number; deltaY: number }
  | { type: "chart-pointer"; phase: "down" | "move" | "up"; x: number; y: number }
  | { type: "chart-png"; dataUrl?: string };

interface ViewState {
  x: number;
  y: number;
  scale: number;
}

interface ChartPreviewProps {
  code: string;
  /** Ask the model to repair code that failed with this error. */
  onFix: (error: string) => void;
  busy: boolean;
}

export function ChartPreview({ code, onFix, busy }: ChartPreviewProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const panStart = useRef<{ x: number; y: number; vx: number; vy: number } | null>(null);

  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<ViewState>({ x: 0, y: 0, scale: 1 });
  const [attempt, setAttempt] = useState(0);

  const viewRef = useRef(view);
  useEffect(() => {
    viewRef.current = view;
  }, [view]);

  const [lastCode, setLastCode] = useState(code);
  if (code !== lastCode) {
    setLastCode(code);
    setReady(false);
    setError(null);
    setView({ x: 0, y: 0, scale: 1 });
  }

  const zoomAt = useCallback((px: number, py: number, factor: number) => {
    setView((prev) => {
      const scale = clamp(prev.scale * factor);
      const k = scale / prev.scale;
      return { scale, x: px - (px - prev.x) * k, y: py - (py - prev.y) * k };
    });
  }, []);

  const zoomCenter = (factor: number) => {
    const rect = viewportRef.current?.getBoundingClientRect();
    zoomAt(rect ? rect.width / 2 : 0, rect ? rect.height / 2 : 0, factor);
  };

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      const iframe = iframeRef.current;
      if (!iframe || event.source !== iframe.contentWindow) return;
      const data = event.data as BridgeMessage | null;
      if (typeof data !== "object" || data === null) return;

      switch (data.type) {
        case "chart-error":
          setError(String(data.message ?? "Failed to render chart"));
          break;
        case "chart-wheel": {
          const v = viewRef.current;
          zoomAt(v.x + data.x * v.scale, v.y + data.y * v.scale, data.deltaY < 0 ? 1.15 : 0.87);
          break;
        }
        case "chart-pointer": {
          if (data.phase === "down") {
            panStart.current = { x: data.x, y: data.y, vx: viewRef.current.x, vy: viewRef.current.y };
          } else if (data.phase === "up") {
            panStart.current = null;
          } else if (panStart.current) {
            const start = panStart.current;
            setView((prev) => ({ ...prev, x: start.vx + (data.x - start.x), y: start.vy + (data.y - start.y) }));
          }
          break;
        }
        case "chart-png":
          if (data.dataUrl) download(data.dataUrl, `chart-${stamp()}.png`);
          break;
      }
    };
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [zoomAt]);

  const handleDownloadHtml = () => {
    const url = URL.createObjectURL(new Blob([buildDocument(code, { bridge: false })], { type: "text/html" }));
    download(url, `chart-${stamp()}.html`);
    URL.revokeObjectURL(url);
  };

  const handleRetry = () => {
    setReady(false);
    setError(null);
    setAttempt((value) => value + 1);
  };

  const status = error ? "error" : ready ? "ready" : "rendering";
  const info = error ? explainChartError(error) : null;
  const iconButton = "size-11 lg:size-8";

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <Button variant="outline" size="icon" className={iconButton} onClick={() => zoomCenter(0.8)} disabled={status !== "ready"} aria-label="Zoom out">
            <Minus className="h-3.5 w-3.5" />
          </Button>
          <span className="w-12 text-center text-xs tabular-nums text-muted-foreground max-sm:hidden">{Math.round(view.scale * 100)}%</span>
          <Button variant="outline" size="icon" className={iconButton} onClick={() => zoomCenter(1.25)} disabled={status !== "ready"} aria-label="Zoom in">
            <Plus className="h-3.5 w-3.5" />
          </Button>
          <Button variant="outline" size="icon" className={iconButton} onClick={() => setView({ x: 0, y: 0, scale: 1 })} disabled={status !== "ready"} aria-label="Fit to view">
            <Maximize2 className="h-3.5 w-3.5" />
          </Button>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="h-11 min-w-11 gap-1.5 max-sm:px-2 lg:h-8 lg:min-w-0"
            onClick={() => iframeRef.current?.contentWindow?.postMessage({ type: "chart-export" }, "*")}
            disabled={status !== "ready"}
          >
            <ImageDown className="h-3.5 w-3.5 max-sm:hidden" aria-hidden />
            PNG
          </Button>
          <Button variant="outline" size="sm" className="h-11 min-w-11 gap-1.5 max-sm:px-2 lg:h-8 lg:min-w-0" onClick={handleDownloadHtml} disabled={status !== "ready"}>
            <FileDown className="h-3.5 w-3.5 max-sm:hidden" aria-hidden />
            HTML
          </Button>
        </div>
      </div>

      {info && (
        <div role="alert" className="space-y-2 rounded-lg border border-destructive/30 bg-destructive/5 p-4">
          <p className="text-sm font-medium text-destructive">This chart could not be drawn</p>
          <p className="text-sm">{info.summary}</p>
          <details className="text-xs text-muted-foreground">
            <summary className="flex min-h-11 cursor-pointer items-center lg:min-h-6">Technical details</summary>
            <p className="break-words font-mono">{error}</p>
          </details>
          <div className="flex flex-wrap gap-2">
            {info.fixable && (
              <Button size="sm" className="h-11 gap-1.5 lg:h-8" onClick={() => onFix(error ?? "")} disabled={busy}>
                <Wrench className="h-3.5 w-3.5" aria-hidden />
                Fix with AI
              </Button>
            )}
            <Button variant="outline" size="sm" className="h-11 gap-1.5 lg:h-8" onClick={handleRetry}>
              <RotateCcw className="h-3.5 w-3.5" aria-hidden />
              Try again
            </Button>
          </div>
        </div>
      )}

      {/* The preview stays white in dark mode: it matches the exported image. */}
      <div
        ref={viewportRef}
        className={cn(
          "relative h-[min(480px,70svh)] w-full touch-none select-none overflow-hidden rounded-lg border border-border bg-white",
          status === "ready" && "cursor-grab active:cursor-grabbing",
          status === "error" && "hidden"
        )}
      >
        <div
          className="absolute inset-0"
          style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})`, transformOrigin: "0 0" }}
        >
          <iframe
            key={`${attempt}:${code}`}
            ref={iframeRef}
            onLoad={() => setReady(true)}
            srcDoc={buildDocument(code, { bridge: true })}
            sandbox="allow-scripts"
            title="Chart preview"
            className="h-full w-full border-0 bg-white"
          />
        </div>

        {status === "rendering" && (
          <div role="status" className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-zinc-500">
            <Loader2 className="h-6 w-6 motion-safe:animate-spin" />
            <p className="text-sm">Rendering chart…</p>
          </div>
        )}
      </div>
    </div>
  );
}
