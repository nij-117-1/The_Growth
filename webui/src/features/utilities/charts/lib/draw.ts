/**
 * Draws a chart in the browser from pasted numbers, with no model call.
 * Pure (no React, no DOM): parses the text, then builds the Chart.js snippet.
 *
 * Accepted input:
 * - A table: the first row holds the headings (label column, then one column per series),
 *   each later row is a label followed by numbers. Comma or tab separated.
 * - A table with no headings: each row is a label followed by numbers.
 * - Pairs: "Jan 12, Feb 19, Mar 3" on one line, or one "Jan 12" per line.
 */
import type { ChartType } from "../types";

export const MAX_ROWS = 100;
export const MAX_SERIES = 6;

export interface ChartSeries {
  name: string;
  values: number[];
}

export interface ChartData {
  labels: string[];
  series: ChartSeries[];
}

export type ParseResult = { ok: true; data: ChartData } | { ok: false; error: string };

/** A number, optionally with a currency sign in front or a % after. */
const NUMBER_CELL = /^[$£€]?\s*([-+]?(?:\d+\.?\d*|\.\d+))\s*%?$/;
/** "label number" such as "Jan 12", "Savings: 600" or "Rent $1200". */
const PAIR = /^(.+?)[\s:=]+[$£€]?\s*([-+]?(?:\d+\.?\d*|\.\d+))\s*%?$/;

const CHART_TYPE_NAMES: Record<ChartType, string> = {
  bar: "bar",
  line: "line",
  doughnut: "doughnut",
};

export const CHART_TYPE_LABEL: Record<ChartType, string> = {
  bar: "Bar",
  line: "Line",
  doughnut: "Doughnut",
};

function parseNumberCell(cell: string): number | null {
  const match = NUMBER_CELL.exec(cell.trim());
  if (!match) return null;
  const value = Number(match[1]);
  return Number.isFinite(value) ? value : null;
}

function splitCells(line: string): string[] {
  const delimiter = line.includes("\t") ? "\t" : ",";
  const cells = line.split(delimiter).map((cell) => cell.trim());
  // A trailing comma adds an empty cell, which is not data.
  while (cells.length > 1 && cells[cells.length - 1] === "") cells.pop();
  return cells;
}

function fail(error: string): ParseResult {
  return { ok: false, error };
}

function parsePairs(pairs: { label: string; value: number }[]): ParseResult {
  if (pairs.length > MAX_ROWS) return fail(`Keep it to ${MAX_ROWS} values.`);
  return {
    ok: true,
    data: {
      labels: pairs.map((pair) => pair.label),
      series: [{ name: "Value", values: pairs.map((pair) => pair.value) }],
    },
  };
}

/** Turns pasted text into labels and one or more series. Errors name the row that failed. */
export function parseChartData(text: string): ParseResult {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line !== "");
  if (lines.length === 0) return fail("Paste some numbers first.");

  const rows = lines.map(splitCells);
  const singleCell = rows.every((cells) => cells.length === 1);

  // Pairs: one line of "label number" items, or one "label number" per line.
  if (singleCell || (rows.length === 1 && rows[0].every((cell) => PAIR.test(cell)))) {
    const items = singleCell ? lines : rows[0];
    const pairs: { label: string; value: number }[] = [];
    for (const item of items) {
      const match = PAIR.exec(item);
      const value = match ? parseNumberCell(match[2]) : null;
      if (!match || value === null) {
        return fail(`"${item}" needs a number at the end, such as "Jan 12".`);
      }
      pairs.push({ label: match[1].trim(), value });
    }
    return parsePairs(pairs);
  }

  // Table: a heading row (text after the label column) or a table without headings.
  const first = rows[0];
  const hasHeading = first.length > 1 && first.slice(1).some((cell) => parseNumberCell(cell) === null);
  const columns = hasHeading ? first.length - 1 : Math.max(...rows.map((cells) => cells.length)) - 1;
  if (columns < 1) return fail("Add a number after each label, such as Jan, 12.");
  if (columns > MAX_SERIES) return fail(`Keep it to ${MAX_SERIES} series (columns after the label).`);

  const names = hasHeading
    ? first.slice(1).map((name, index) => name || `Series ${index + 1}`)
    : columns === 1
      ? ["Value"]
      : Array.from({ length: columns }, (_, index) => `Series ${index + 1}`);

  const dataRows = hasHeading ? rows.slice(1) : rows;
  if (dataRows.length === 0) return fail("Add at least one row of numbers under the headings.");
  if (dataRows.length > MAX_ROWS) return fail(`Keep it to ${MAX_ROWS} rows.`);

  const labels: string[] = [];
  const series: ChartSeries[] = names.map((name) => ({ name, values: [] }));
  for (const [index, cells] of dataRows.entries()) {
    const rowNumber = index + (hasHeading ? 2 : 1);
    const label = cells[0] ?? "";
    if (!label) return fail(`Row ${rowNumber} has no label in its first column.`);
    if (cells.length - 1 !== columns) {
      return fail(`Row ${rowNumber} ("${label}") has ${cells.length - 1} after the label, expected ${columns}.`);
    }
    const values = cells.slice(1).map((cell) => parseNumberCell(cell));
    const bad = values.findIndex((value) => value === null);
    if (bad !== -1) {
      return fail(`Row ${rowNumber} ("${label}"): "${cells[bad + 1]}" is not a number.`);
    }
    labels.push(label);
    values.forEach((value, column) => series[column].values.push(value as number));
  }

  return { ok: true, data: { labels, series } };
}

/** A JSON literal that is safe inside a <script> element. */
function scriptJson(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

const PALETTE = ["#2563eb", "#16a34a", "#f59e0b", "#dc2626", "#7c3aed", "#0891b2"];

/** The chart snippet the preview and the HTML download run. Chart.js is loaded by the frame. */
export function buildChartCode(type: ChartType, data: ChartData): string {
  const used = type === "doughnut" ? data.series.slice(0, 1) : data.series;
  const datasets = used.map((series, index) => {
    const color = PALETTE[index % PALETTE.length];
    if (type === "doughnut") {
      return {
        label: series.name,
        data: series.values,
        backgroundColor: data.labels.map((_, slice) => PALETTE[slice % PALETTE.length]),
      };
    }
    if (type === "line") {
      return { label: series.name, data: series.values, borderColor: color, backgroundColor: color, tension: 0.3, pointRadius: 3 };
    }
    return { label: series.name, data: series.values, backgroundColor: color, borderRadius: 4 };
  });

  const config = {
    type,
    data: { labels: data.labels, datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: type === "doughnut" || used.length > 1 } },
      ...(type === "doughnut" ? {} : { scales: { y: { beginAtZero: true } } }),
    },
  };

  return [
    '<div style="position:relative;width:100%;height:100%"><canvas id="chart"></canvas></div>',
    "<script>",
    `new Chart(document.getElementById("chart"), ${scriptJson(config)});`,
    "</script>",
  ].join("\n");
}

/** One plain sentence for the result, saying what was drawn. */
export function describeChart(type: ChartType, data: ChartData): string {
  const rows = `${data.labels.length} ${data.labels.length === 1 ? "row" : "rows"}`;
  const names = data.series.map((series) => series.name);
  const from =
    type === "doughnut"
      ? `from ${names[0]}`
      : `from ${names.length === 1 ? "1 series" : `${names.length} series`} (${names.join(", ")})`;
  const note = type === "doughnut" && data.series.length > 1 ? " A doughnut shows the first series only." : "";
  return `A ${CHART_TYPE_NAMES[type]} chart with ${rows} ${from}.${note} Check the labels and numbers against your data.`;
}
