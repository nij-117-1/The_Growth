/** CSV export. Text that a spreadsheet could run as a formula gets a leading apostrophe. */
import type { Metric, Score } from "../../types";
import { formatValue } from "./values";

const FORMULA_START = /^(\s*[=+\-@＝＋－＠]|[\t\r\n])/;

const quote = (text: string) => `"${text.replace(/"/g, '""')}"`;

/** For anything a person typed. */
export function textCell(text: string): string {
  return quote(FORMULA_START.test(text) ? `'${text}` : text);
}

export function toCsv(metrics: Metric[], scores: Score[]): string {
  const rows = ["Measure,Date,Result,Number,Unit,Note"];
  for (const metric of metrics) {
    const own = scores.filter((score) => score.metricId === metric.id).sort((a, b) => a.date.localeCompare(b.date));
    for (const score of own) {
      const shown = formatValue(score.value, metric.unit);
      rows.push(
        [
          textCell(metric.name),
          quote(score.date),
          textCell(shown),
          String(score.value),
          textCell(metric.unit),
          textCell(score.note),
        ].join(","),
      );
    }
  }
  return `${rows.join("\r\n")}\r\n`;
}
