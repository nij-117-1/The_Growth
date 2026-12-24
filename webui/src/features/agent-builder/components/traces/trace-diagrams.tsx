// src/features/agent-builder/components/traces/trace-diagrams.tsx
/**
 * Sequence and architecture views for one trace. Each shows a Mermaid diagram
 * next to a table of its steps or components. The diagram follows the app's
 * light or dark theme.
 */
"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useTheme } from "next-themes";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import type { TraceArchitecture } from "../../lib/trace-architecture";
import type { TraceSequence } from "../../lib/trace-flow";
import { formatDuration, type SpanRole } from "../../lib/trace-view";

const ROLE_LABELS: Record<SpanRole, string> = {
  agent: "Agent",
  llm: "LLM",
  tool: "Tool",
  wrapper: "Wrapper",
  other: "Other",
};

function MermaidDiagram({ source }: { source: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  // Phones show the diagram at a readable size (pan to see all) unless fitted to the screen.
  const [fit, setFit] = useState(false);
  const { resolvedTheme } = useTheme();
  const id = `agent-trace-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { default: mermaid } = await import("mermaid");
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: "strict",
          theme: resolvedTheme === "dark" ? "dark" : "default",
        });
        const { svg } = await mermaid.render(id, source);
        if (!cancelled && containerRef.current) {
          containerRef.current.innerHTML = svg;
          const width = containerRef.current.querySelector("svg")?.viewBox.baseVal?.width;
          if (width) containerRef.current.style.setProperty("--diagram-width", `${Math.round(width * 0.75)}px`);
          setError(null);
          setReady(true);
        }
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to render diagram");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [source, resolvedTheme, id]);

  if (error) {
    return (
      <div className="space-y-2">
        <p role="alert" className="text-sm text-muted-foreground">
          The diagram could not be drawn. The table above still lists every step.
        </p>
        <CodeBlock value={error} />
      </div>
    );
  }
  return (
    <div className="relative">
      {!ready && (
        <p role="status" className="absolute inset-0 flex items-center justify-center text-sm text-muted-foreground">
          Drawing diagram…
        </p>
      )}
      {ready && (
        <Button type="button" variant="outline" className="mb-2 h-11 w-full md:hidden" onClick={() => setFit((value) => !value)}>
          {fit ? "Show larger" : "Fit to screen"}
        </Button>
      )}
      <div
        ref={containerRef}
        className={cn(
          "min-h-24 overflow-auto rounded-md border bg-card p-4 [&_svg]:mx-auto [&_svg]:max-w-full",
          !fit && "max-md:[&_svg]:w-(--diagram-width)! max-md:[&_svg]:max-w-none!",
        )}
      />
    </div>
  );
}

function CodeBlock({ value }: { value: string }) {
  if (!value) return <p className="text-sm text-muted-foreground">No data</p>;
  return <pre className="max-h-96 overflow-auto whitespace-pre-wrap break-all rounded-md bg-muted p-3 text-xs">{value}</pre>;
}

export function SequenceView({ sequence }: { sequence: TraceSequence }) {
  if (sequence.steps.length === 0) {
    return <p className="text-sm text-muted-foreground">No agent, model, or tool calls found in this trace.</p>;
  }

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_300px]">
      <div className="min-w-0 space-y-6">
        <ol className="grid grid-cols-1 gap-2 lg:hidden">
          {sequence.steps.map((step) => (
            <li key={step.span_id} className="space-y-1.5 rounded-lg border bg-card p-3">
              <p className="break-words text-sm">
                <span className="text-muted-foreground">{step.step}. {step.from} → </span>
                <span className="font-medium">{step.to}</span>
              </p>
              <div className="flex flex-wrap items-center gap-2 text-xs tabular-nums text-muted-foreground">
                <Badge variant="outline">{ROLE_LABELS[step.role]}</Badge>
                <Badge variant={step.status === "ERROR" ? "destructive" : "secondary"}>{step.status}</Badge>
                <span>
                  at {formatDuration(step.start_offset_ms)} · took {formatDuration(step.duration_ms)}
                </span>
              </div>
            </li>
          ))}
        </ol>
        <div className="hidden overflow-x-auto rounded-lg border lg:block">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12">#</TableHead>
                <TableHead>From</TableHead>
                <TableHead>To</TableHead>
                <TableHead>Type</TableHead>
                <TableHead className="text-right">Offset</TableHead>
                <TableHead className="text-right">Duration</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sequence.steps.map((step) => (
                <TableRow key={step.span_id}>
                  <TableCell>{step.step}</TableCell>
                  <TableCell className="text-sm">{step.from}</TableCell>
                  <TableCell className="text-sm font-medium">{step.to}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{ROLE_LABELS[step.role]}</Badge>
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-right text-xs">{formatDuration(step.start_offset_ms)}</TableCell>
                  <TableCell className="whitespace-nowrap text-right text-xs">{formatDuration(step.duration_ms)}</TableCell>
                  <TableCell>
                    <Badge variant={step.status === "ERROR" ? "destructive" : "secondary"}>{step.status}</Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-semibold">Sequence diagram</h3>
          <MermaidDiagram source={sequence.mermaid} />
        </div>

        <details className="space-y-2">
          <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:min-h-6">Mermaid source</summary>
          <CodeBlock value={sequence.mermaid} />
        </details>
      </div>

      <div className="min-w-0 space-y-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Participants</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {sequence.participants.map((name) => (
              <Badge key={name} variant="secondary" className="h-auto max-w-full whitespace-normal break-all md:h-5 md:truncate md:whitespace-nowrap md:break-normal">
                {name}
              </Badge>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Connections</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableBody>
                {sequence.edges.map((edge) => (
                  <TableRow key={`${edge.from}-${edge.to}`}>
                    <TableCell className="whitespace-normal break-all text-xs md:break-normal">
                      {edge.from} → {edge.to}
                    </TableCell>
                    <TableCell className="text-right text-xs">{edge.count}×</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export function ArchitectureView({ architecture }: { architecture: TraceArchitecture }) {
  if (architecture.nodes.length === 0) {
    return <p className="text-sm text-muted-foreground">No agents, tools, or model calls found in this trace.</p>;
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_280px]">
      <div className="min-w-0 space-y-4">
        <MermaidDiagram source={architecture.mermaid} />
        <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
          <Badge variant="outline">Agent: ( )</Badge>
          <Badge variant="outline">LLM: {"{{ }}"}</Badge>
          <Badge variant="outline">Tool: [[ ]]</Badge>
          <Badge variant="outline">— calls →</Badge>
          <Badge variant="outline">- - then →</Badge>
        </div>
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Components</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableBody>
              {architecture.nodes.map((node) => (
                <TableRow key={node.key}>
                  <TableCell className="whitespace-normal break-all text-sm md:break-normal">{node.label}</TableCell>
                  <TableCell className="text-right">
                    <Badge variant="outline">{ROLE_LABELS[node.role]}</Badge>
                  </TableCell>
                  <TableCell className="text-right text-xs">{node.count}×</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
