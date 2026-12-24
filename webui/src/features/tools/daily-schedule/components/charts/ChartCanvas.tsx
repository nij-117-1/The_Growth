// src/features/tools/daily-schedule/components/charts/ChartCanvas.tsx
/**
 * Thin React wrapper around Chart.js. The chart is rebuilt when its config changes, which is
 * cheap at these sizes. Every chart carries a text summary for screen readers.
 */
"use client";

import { useEffect, useRef } from "react";
import { Chart, type ChartConfiguration, type ChartTypeRegistry } from "chart.js";
import "./register-charts";

interface ChartCanvasProps<T extends keyof ChartTypeRegistry> {
  config: ChartConfiguration<T>;
  label: string;
  summary: string;
  height?: number;
}

export function ChartCanvas<T extends keyof ChartTypeRegistry>({ config, label, summary, height = 220 }: ChartCanvasProps<T>) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const chart = new Chart(canvas, config);
    return () => chart.destroy();
  }, [config]);

  return (
    <div className="relative w-full" style={{ height }}>
      <canvas ref={canvasRef} role="img" aria-label={label} />
      <p className="sr-only">{summary}</p>
    </div>
  );
}
