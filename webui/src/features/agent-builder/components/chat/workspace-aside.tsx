/** The desktop column holding the workspace. Its left edge drags, or moves with the arrow keys. */
"use client";

import { useRef, useState, type ReactNode } from "react";

const KEY = "agent-chat.workspace-width";
const MIN = 30;
const MAX = 70;
const STEP = 5;

const clamp = (value: number) => Math.min(MAX, Math.max(MIN, Math.round(value)));

/** Only drawn after a click, so reading storage here cannot break hydration. */
function readWidth() {
  try {
    const saved = Number(localStorage.getItem(KEY));
    return saved ? clamp(saved) : 50;
  } catch {
    return 50;
  }
}

export function WorkspaceAside({ children }: { children: ReactNode }) {
  const [width, setWidth] = useState(readWidth);
  const aside = useRef<HTMLElement>(null);

  function resize(next: number) {
    setWidth(clamp(next));
    try {
      localStorage.setItem(KEY, String(clamp(next)));
    } catch {
      // Blocked storage: the width lasts until the panel closes.
    }
  }

  return (
    <aside ref={aside} aria-label="Workspace" className="relative min-h-0 min-w-80 shrink-0 border-l" style={{ width: `${width}%` }}>
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize workspace"
        aria-valuenow={width}
        aria-valuemin={MIN}
        aria-valuemax={MAX}
        tabIndex={0}
        className="absolute inset-y-0 -left-1.5 z-10 w-3 cursor-col-resize touch-none after:absolute after:inset-y-0 after:left-[5px] after:w-0.5 hover:after:bg-primary/50 focus-visible:outline-none focus-visible:after:bg-primary"
        onPointerDown={(event) => {
          event.preventDefault();
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          const parent = aside.current?.parentElement?.getBoundingClientRect();
          if (parent && event.currentTarget.hasPointerCapture(event.pointerId)) resize(((parent.right - event.clientX) / parent.width) * 100);
        }}
        onKeyDown={(event) => {
          if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
          event.preventDefault();
          resize(width + (event.key === "ArrowLeft" ? STEP : -STEP));
        }}
      />
      {children}
    </aside>
  );
}
