// src/features/tools/habit-tracker/components/charts/Heatmap.tsx
/**
 * Calendar heatmap, one column per week and one row per weekday (Sunday at the top). Built with
 * plain CSS grid, so no chart library is needed for it.
 */
import { parseDateKey, weekdayOf } from "../../lib/dates";

export interface HeatCellInput {
  day: string;
  /** 0 to 1 share of the day that was done, or null when nothing was due. */
  ratio: number | null;
  title?: string;
}

interface HeatmapProps {
  cells: HeatCellInput[];
  /** Tailwind background class used for filled cells, e.g. "bg-primary" or "bg-orange-500". */
  tone?: string;
  summary: string;
}

function cellClass(ratio: number | null, tone: string): string {
  if (ratio === null) return "bg-muted/40";
  if (ratio <= 0) return "bg-muted";
  if (ratio < 0.5) return `${tone} opacity-30`;
  if (ratio < 1) return `${tone} opacity-65`;
  return tone;
}

export function Heatmap({ cells, tone = "bg-primary", summary }: HeatmapProps) {
  if (cells.length === 0) return null;
  const lead = weekdayOf(cells[0].day);
  const padded: (HeatCellInput | null)[] = [...Array.from({ length: lead }, () => null), ...cells];

  return (
    <div className="overflow-x-auto pb-1">
      <div role="img" aria-label={summary} className="inline-grid auto-cols-max grid-flow-col gap-[3px]" style={{ gridTemplateRows: "repeat(7, minmax(0, 1fr))" }}>
        {padded.map((cell, index) =>
          cell ? (
            <span
              key={cell.day}
              aria-hidden="true"
              title={cell.title ?? `${parseDateKey(cell.day).toLocaleDateString()}: ${cell.ratio === null ? "nothing due" : `${Math.round(cell.ratio * 100)}% done`}`}
              className={`size-3 rounded-[3px] ${cellClass(cell.ratio, tone)}`}
            />
          ) : (
            <span key={`pad-${index}`} aria-hidden="true" className="size-3" />
          ),
        )}
      </div>
    </div>
  );
}
