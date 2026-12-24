"use client";

/** Two fingers pan and pinch; Ctrl or Cmd with the wheel (and trackpad pinch) zooms. */
import { useEffect, useRef, type RefObject } from "react";

interface Options {
  scroller: RefObject<HTMLDivElement | null>;
  content: RefObject<HTMLDivElement | null>;
  gesture: RefObject<boolean>;
  /** Zoom by `factor`, keeping the point at these client coordinates still. */
  onZoom: (factor: number, clientX: number, clientY: number) => void;
}

export function useZoomGestures({ scroller, content, gesture, onZoom }: Options) {
  const zoomRef = useRef(onZoom);
  useEffect(() => {
    zoomRef.current = onZoom;
  }, [onZoom]);

  useEffect(() => {
    const el = scroller.current;
    const inner = content.current;
    if (!el || !inner) return;
    let start: { distance: number; scale: number; x: number; y: number } | null = null;

    const read = (touches: TouchList) => {
      const [a, b] = [touches[0], touches[1]];
      return {
        distance: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1,
        x: (a.clientX + b.clientX) / 2,
        y: (a.clientY + b.clientY) / 2,
      };
    };
    const onStart = (event: TouchEvent) => {
      if (event.touches.length !== 2) return;
      gesture.current = true;
      start = { ...read(event.touches), scale: 1 };
      const box = inner.getBoundingClientRect();
      inner.style.transformOrigin = `${start.x - box.left}px ${start.y - box.top}px`;
    };
    const onMove = (event: TouchEvent) => {
      if (!start || event.touches.length !== 2) return;
      event.preventDefault();
      const next = read(event.touches);
      el.scrollBy(start.x - next.x, start.y - next.y);
      start.x = next.x;
      start.y = next.y;
      start.scale = next.distance / start.distance;
      inner.style.transform = `scale(${start.scale})`;
    };
    const onEnd = (event: TouchEvent) => {
      if (start && event.touches.length < 2) {
        inner.style.transform = "";
        if (Math.abs(start.scale - 1) > 0.03) zoomRef.current(start.scale, start.x, start.y);
        start = null;
      }
      // Stay in gesture mode until every finger is up, so the last one draws nothing.
      if (event.touches.length === 0) window.setTimeout(() => (gesture.current = false), 0);
    };
    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      zoomRef.current(Math.exp(-Math.max(-50, Math.min(50, event.deltaY)) / 200), event.clientX, event.clientY);
    };

    el.addEventListener("touchstart", onStart, { passive: true });
    el.addEventListener("touchmove", onMove, { passive: false });
    el.addEventListener("touchend", onEnd);
    el.addEventListener("touchcancel", onEnd);
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      el.removeEventListener("touchstart", onStart);
      el.removeEventListener("touchmove", onMove);
      el.removeEventListener("touchend", onEnd);
      el.removeEventListener("touchcancel", onEnd);
      el.removeEventListener("wheel", onWheel);
    };
  }, [scroller, content, gesture]);
}
