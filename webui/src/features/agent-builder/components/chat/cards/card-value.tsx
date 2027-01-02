/** A custom card, drawn from the shape of its data, so any schema works. All text is shown as plain text. */
"use client";

import { humanize } from "../../../lib/custom-cards";

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const isScalar = (value: unknown) => value === null || typeof value !== "object";
const scalar = (value: unknown) => (typeof value === "boolean" ? (value ? "Yes" : "No") : value === null || value === "" ? "-" : String(value));

export function CardValue({ value, depth = 0 }: { value: unknown; depth?: number }) {
  if (isScalar(value)) return <span className="whitespace-pre-wrap [overflow-wrap:anywhere]">{scalar(value)}</span>;
  if (depth > 4) return <code className="text-xs [overflow-wrap:anywhere]">{JSON.stringify(value)}</code>;
  if (Array.isArray(value)) {
    if (!value.length) return <span className="text-muted-foreground">None</span>;
    // Flat records with the same few fields read best as a table.
    if (value.every((row) => isObject(row) && Object.values(row).every(isScalar))) {
      const rows = value as Record<string, unknown>[];
      const columns = [...new Set(rows.flatMap(Object.keys))];
      if (columns.length <= 6) {
        return (
          <div className="overflow-x-auto rounded-md border" tabIndex={0}>
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/60">
                <tr>{columns.map((column) => <th key={column} scope="col" className="px-2 py-1.5 font-medium">{humanize(column)}</th>)}</tr>
              </thead>
              <tbody>
                {rows.map((row, i) => (
                  <tr key={i} className="border-t align-top">
                    {columns.map((column) => <td key={column} className="px-2 py-1.5">{scalar(row[column] ?? null)}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      }
    }
    return (
      <ul className={value.every(isScalar) ? "list-disc space-y-1 pl-5" : "space-y-2"}>
        {value.map((item, i) => (
          <li key={i} className={isScalar(item) ? undefined : "rounded-md border p-2"}>
            <CardValue value={item} depth={depth + 1} />
          </li>
        ))}
      </ul>
    );
  }
  return (
    <dl className="space-y-2">
      {Object.entries(value as Record<string, unknown>).map(([key, item]) => (
        <div key={key}>
          <dt className="text-xs font-medium text-muted-foreground">{humanize(key)}</dt>
          <dd className="mt-0.5">
            <CardValue value={item} depth={depth + 1} />
          </dd>
        </div>
      ))}
    </dl>
  );
}
