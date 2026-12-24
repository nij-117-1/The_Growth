"use client";

/** Highlights, lines and pen strokes of one page, plus the capture surface for drawing tools. */
import { useRef, useState, type PointerEvent as ReactPointerEvent, type RefObject } from "react";
import type { Mark, MarkColor } from "../types";
import { clamp, hitMark } from "../lib/geometry";

export type Tool = "read" | "pen" | "eraser" | "note";

export const colorVar = (color: MarkColor) => `var(--mark-${color})`;
const PEN_WIDTH = 2.5;

export function MarkShapes({ marks, aspect, draft, draftColor }: {
  marks: Mark[];
  aspect: number;
  draft?: number[];
  draftColor?: MarkColor;
}) {
  const h = 1000 * aspect;
  const path = (points: number[]) => {
    let d = "";
    for (let i = 0; i + 1 < points.length; i += 2) d += `${i ? "L" : "M"}${points[i] * 1000} ${points[i + 1] * h}`;
    return d;
  };
  const stroke = (key: string, points: number[], color: MarkColor) => (
    <path key={key} d={path(points)} fill="none" stroke={colorVar(color)} strokeWidth={PEN_WIDTH}
      strokeLinecap="round" strokeLinejoin="round" />
  );
  return (
    <svg viewBox={`0 0 1000 ${h}`} className="pointer-events-none absolute inset-0 size-full mix-blend-multiply" aria-hidden="true">
      {marks.map((mark) => {
        if (mark.kind === "ink") return stroke(mark.id, mark.points, mark.color);
        if (mark.kind === "note") return null;
        return mark.rects.map((r, i) => {
          if (mark.kind === "highlight") {
            return <rect key={`${mark.id}-${i}`} x={r.x * 1000} y={r.y * h} width={r.w * 1000} height={r.h * h}
              fill={colorVar(mark.color)} opacity={0.5} />;
          }
          const y = (r.y + r.h * (mark.kind === "strike" ? 0.55 : 0.95)) * h;
          return <line key={`${mark.id}-${i}`} x1={r.x * 1000} x2={(r.x + r.w) * 1000} y1={y} y2={y}
            stroke={colorVar(mark.color)} strokeWidth={2.5} />;
        });
      })}
      {draft && draftColor ? stroke("draft", draft, draftColor) : null}
    </svg>
  );
}

interface CaptureProps {
  tool: Exclude<Tool, "read">;
  color: MarkColor;
  marks: Mark[];
  aspect: number;
  /** Set once a stylus has been used; from then on fingers scroll. */
  penSeenRef: RefObject<boolean>;
  /** Set while two fingers are pinching or panning. */
  gestureRef: RefObject<boolean>;
  onStroke: (points: number[]) => void;
  onErase: (mark: Mark) => void;
  onNote: (x: number, y: number) => void;
  onPan: (dx: number, dy: number) => void;
}

export function CaptureLayer(props: CaptureProps) {
  const { tool, color, marks, aspect, penSeenRef, gestureRef } = props;
  const [draft, setDraft] = useState<number[]>([]);
  const points = useRef<number[]>([]);
  const active = useRef<{ id: number; pan: boolean; x: number; y: number } | null>(null);
  const erased = useRef(new Set<string>());

  const locate = (event: ReactPointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    return [clamp((event.clientX - box.left) / box.width), clamp((event.clientY - box.top) / box.height)] as const;
  };

  const erase = (x: number, y: number) => {
    for (const mark of marks) {
      if (mark.kind !== "note" && !erased.current.has(mark.id) && hitMark(mark, x, y, aspect)) {
        erased.current.add(mark.id);
        props.onErase(mark);
      }
    }
  };

  const reset = () => {
    active.current = null;
    points.current = [];
    setDraft([]);
  };

  return (
    <div
      className="absolute inset-0 z-10 cursor-crosshair touch-none select-none"
      onPointerDown={(event) => {
        if (event.button !== 0 || active.current) return;
        if (event.pointerType === "pen") penSeenRef.current = true;
        const pan = event.pointerType === "touch" && penSeenRef.current;
        active.current = { id: event.pointerId, pan, x: event.clientX, y: event.clientY };
        event.currentTarget.setPointerCapture(event.pointerId);
        if (pan) return;
        const [x, y] = locate(event);
        if (tool === "pen") {
          points.current = [x, y];
          setDraft(points.current);
        } else if (tool === "eraser") {
          erased.current.clear();
          erase(x, y);
        }
      }}
      onPointerMove={(event) => {
        const current = active.current;
        if (!current || current.id !== event.pointerId) return;
        if (gestureRef.current) return reset();
        if (current.pan) {
          props.onPan(current.x - event.clientX, current.y - event.clientY);
          current.x = event.clientX;
          current.y = event.clientY;
          return;
        }
        const [x, y] = locate(event);
        if (tool === "eraser") erase(x, y);
        if (tool === "pen" && points.current.length < 7998) {
          points.current = [...points.current, x, y];
          setDraft(points.current);
        }
      }}
      onPointerUp={(event) => {
        const current = active.current;
        if (!current || current.id !== event.pointerId) return;
        if (!current.pan && !gestureRef.current) {
          if (tool === "pen" && points.current.length) props.onStroke(points.current);
          if (tool === "note") props.onNote(...locate(event));
        }
        reset();
      }}
      onPointerCancel={reset}
    >
      {tool === "pen" && <MarkShapes marks={[]} aspect={aspect} draft={draft} draftColor={color} />}
    </div>
  );
}
