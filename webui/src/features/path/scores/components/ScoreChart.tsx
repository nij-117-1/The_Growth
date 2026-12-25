import type { Metric, Score } from "../../types";
import { daysBetween } from "@/features/tools/tasks/lib/dates";
import type { Summary } from "../lib/stats";
import { formatDate, formatValue } from "../lib/values";

const MAX_POINTS = 60;

/**
 * A line chart where up always means better. Labels are HTML, so they stay readable at any width.
 * The list of results below the chart holds the same data as text.
 */
export function ScoreChart({ metric, summary }: { metric: Metric; summary: Summary }) {
  const points: Score[] = summary.ordered.slice(-MAX_POINTS);
  if (points.length < 2) {
    return <p className="rounded-lg border border-dashed border-border p-4 text-muted-foreground">Add one more result to see how it changes over time.</p>;
  }
  const values = points.map((p) => p.value);
  if (metric.target !== null) values.push(metric.target);
  const low = Math.min(...values);
  const high = Math.max(...values);
  const span = daysBetween(points[0].date, points[points.length - 1].date);
  const x = (p: Score, i: number) => 2 + 96 * (span ? daysBetween(points[0].date, p.date) / span : i / (points.length - 1));
  const y = (value: number) => {
    const share = high === low ? 0.5 : (value - low) / (high - low);
    return 46 - 42 * (metric.better === "higher" ? share : 1 - share);
  };
  const [top, bottom] = metric.better === "higher" ? [high, low] : [low, high];
  const dot = (p: Score, i: number) => `M${x(p, i)} ${y(p.value)}h0`;
  const bestIndex = points.findIndex((p) => p.id === summary.best?.id);
  const first = points[0];
  const last = points[points.length - 1];

  return (
    <figure className="space-y-1">
      <div className="flex gap-2">
        <div className="flex flex-col justify-between text-right text-xs text-muted-foreground" aria-hidden="true">
          <span>{formatValue(top, metric.unit)}</span>
          {high !== low && <span>{formatValue(bottom, metric.unit)}</span>}
        </div>
        <svg
          role="img"
          aria-label={`Chart of ${metric.name}: ${points.length} results, from ${formatValue(first.value, metric.unit)} on ${formatDate(first.date)} to ${formatValue(last.value, metric.unit)} on ${formatDate(last.date)}.`}
          viewBox="0 0 100 50"
          preserveAspectRatio="none"
          className="h-48 min-w-0 flex-1 text-primary"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {metric.target !== null && (
            <path d={`M0 ${y(metric.target)}H100`} className="text-muted-foreground" strokeDasharray="6 4" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
          )}
          <path d={points.map((p, i) => `${i ? "L" : "M"}${x(p, i)} ${y(p.value)}`).join("")} strokeWidth={2} vectorEffect="non-scaling-stroke" />
          <path d={points.map(dot).join("")} strokeWidth={7} vectorEffect="non-scaling-stroke" />
          {bestIndex >= 0 && <path d={dot(points[bestIndex], bestIndex)} strokeWidth={13} vectorEffect="non-scaling-stroke" />}
        </svg>
      </div>
      <div className="flex justify-between text-xs text-muted-foreground" aria-hidden="true">
        <span>{formatDate(first.date)}</span>
        <span>{formatDate(last.date)}</span>
      </div>
      <figcaption className="text-xs text-muted-foreground">
        Higher on the chart is better. The big dot is your best{metric.target !== null ? ", and the dashed line is your target" : ""}.
        {summary.ordered.length > MAX_POINTS ? ` Showing the last ${MAX_POINTS} results.` : ""}
      </figcaption>
    </figure>
  );
}
