"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PANEL } from "./Messages";

export interface Report {
  pathId: string;
  goal: string;
  plain: string;
  withResults: string;
}

export function ReportPanel({ reports, activeId }: { reports: Report[]; activeId: string }) {
  const [pathId, setPathId] = useState(activeId);
  const [results, setResults] = useState(false);
  const [done, setDone] = useState("");
  const report = reports.find((item) => item.pathId === pathId) ?? reports[0];
  if (!report) return null;

  function download() {
    const url = URL.createObjectURL(new Blob([results ? report.withResults : report.plain], { type: "text/markdown;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "progress-report.md";
    link.click();
    URL.revokeObjectURL(url);
    setDone("Downloaded progress-report.md. Read it before you send it.");
  }

  return (
    <section aria-labelledby="report" className={`${PANEL} space-y-3`}>
      <h2 id="report" className="text-sm font-semibold">
        Coach not in this app?
      </h2>
      <p className="text-sm text-muted-foreground">Download a report of your progress and send it yourself.</p>
      {reports.length > 1 && (
        <label className="block space-y-1 text-sm font-medium">
          Path for the report
          <select
            className="block min-h-11 w-full rounded-md border border-input bg-background px-3 text-base md:text-sm"
            value={report.pathId}
            onChange={(event) => setPathId(event.target.value)}
          >
            {reports.map((item) => (
              <option key={item.pathId} value={item.pathId}>
                {item.goal}
              </option>
            ))}
          </select>
        </label>
      )}
      <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
        <input type="checkbox" className="size-5 shrink-0 accent-primary" checked={results} onChange={(event) => setResults(event.target.checked)} />
        Include my results
      </label>
      <Button type="button" variant="outline" className="min-h-11 w-full" onClick={download}>
        <Download aria-hidden /> Download a progress report
      </Button>
      <p role="status" className="text-sm text-muted-foreground">
        {done}
      </p>
    </section>
  );
}
