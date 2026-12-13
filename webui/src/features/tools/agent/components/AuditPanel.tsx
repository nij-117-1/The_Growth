"use client";

// src/features/tools/agent/components/AuditPanel.tsx
/** Recent tool calls and the decision behind each one (auto, approved, edited, denied, blocked). */
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { clearAudit, loadAudit } from "../actions";
import type { AuditEntry } from "../types";

export function AuditPanel() {
  const [entries, setEntries] = useState<AuditEntry[] | null>(null);

  useEffect(() => {
    let active = true;
    loadAudit().then((result) => {
      if (!active) return;
      if (result.ok) setEntries(result.data);
      else toast.error(result.error);
    });
    return () => {
      active = false;
    };
  }, []);

  const clear = async () => {
    if (!window.confirm("Clear the audit log?")) return;
    const result = await clearAudit();
    if (result.ok) setEntries([]);
    else toast.error(result.error);
  };

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <div>
          <CardTitle className="text-base">Audit log</CardTitle>
          <CardDescription>Every tool call, newest first. Arguments and result previews are kept.</CardDescription>
        </div>
        <Button variant="outline" size="sm" onClick={clear} disabled={!entries?.length}>
          Clear
        </Button>
      </CardHeader>
      <CardContent className="space-y-2">
        {entries === null && <p className="text-sm text-muted-foreground">Loading…</p>}
        {entries?.length === 0 && <p className="text-sm text-muted-foreground">No tool calls yet.</p>}
        <ul className="max-h-[560px] space-y-2 overflow-y-auto">
          {entries?.map((entry) => (
            <li key={entry.id} className="rounded-md border p-2 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-sm">{entry.tool}</span>
                <Badge variant="outline">{entry.decision}</Badge>
                <Badge variant={entry.outcome === "error" ? "destructive" : "secondary"}>{entry.outcome}</Badge>
                <span className="ml-auto text-muted-foreground">{new Date(entry.at).toLocaleString()}</span>
              </div>
              <pre className="mt-1 max-h-24 overflow-auto whitespace-pre-wrap break-words font-mono text-muted-foreground">
                {JSON.stringify(entry.args)}
              </pre>
              {entry.resultPreview && <p className="mt-1 line-clamp-2 text-muted-foreground">{entry.resultPreview}</p>}
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
