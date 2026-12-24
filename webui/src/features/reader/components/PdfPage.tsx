"use client";

/** One page: the drawn canvas and the invisible, selectable text over it. */
import { memo, useEffect, useRef, type ReactNode } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { loadPdfJs } from "../lib/pdf-engine";

/** iOS Safari drops canvases that grow too large, so the pixel count is capped. */
const MAX_CANVAS_PIXELS = 8_000_000;

interface PdfPageProps {
  pdf: PDFDocumentProxy;
  number: number;
  width: number;
  height: number;
  /** Drawn between the page and its text, so words stay selectable over highlights. */
  under?: ReactNode;
  over?: ReactNode;
}

export const PdfPage = memo(function PdfPage({ pdf, number, width, height, under, over }: PdfPageProps) {
  const canvasHost = useRef<HTMLDivElement>(null);
  const textHost = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    let cancel = () => {};
    void (async () => {
      const [page, pdfjs] = await Promise.all([pdf.getPage(number), loadPdfJs()]);
      if (cancelled || !canvasHost.current || !textHost.current) return;
      const base = page.getViewport({ scale: 1 });
      const scale = width / base.width;
      const viewport = page.getViewport({ scale });
      const ratio = Math.min(
        window.devicePixelRatio || 1,
        3,
        Math.sqrt(MAX_CANVAS_PIXELS / (viewport.width * viewport.height)),
      );
      // Draw off screen and swap, so zooming never shows a blank page.
      const canvas = document.createElement("canvas");
      canvas.width = Math.floor(viewport.width * ratio);
      canvas.height = Math.floor(viewport.height * ratio);
      canvas.className = "size-full";
      const task = page.render({ canvas, viewport, transform: ratio === 1 ? undefined : [ratio, 0, 0, ratio, 0, 0] });
      cancel = () => task.cancel();
      await task.promise;
      if (cancelled) return;
      canvasHost.current?.replaceChildren(canvas);

      const container = document.createElement("div");
      container.className = "textLayer";
      container.style.setProperty("--total-scale-factor", String(scale * page.userUnit));
      textHost.current?.replaceChildren(container);
      const layer = new pdfjs.TextLayer({ textContentSource: page.streamTextContent(), container, viewport });
      cancel = () => layer.cancel();
      await layer.render();
    })().catch((error: unknown) => {
      const name = error instanceof Error ? error.name : "";
      if (!cancelled && name !== "RenderingCancelledException" && name !== "AbortException") {
        console.error(`[reader] page ${number}`, error);
      }
    });
    return () => {
      cancelled = true;
      cancel();
    };
  }, [pdf, number, width]);

  return (
    <div className="relative bg-white shadow-md" style={{ width, height }}>
      <div ref={canvasHost} className="absolute inset-0" aria-hidden="true" />
      {under}
      <div ref={textHost} className="absolute inset-0" />
      {over}
    </div>
  );
});
