/**
 * One trace: summary, then tabs for the span timeline, call sequence, and architecture.
 */
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { buildTraceArchitecture } from "../../lib/trace-architecture";
import { buildTraceSequence } from "../../lib/trace-flow";
import type { TraceDetail } from "../../lib/trace-store";
import { summarizeTrace } from "../../lib/trace-summary";
import { formatCount, formatDuration } from "../../lib/trace-view";
import { ArchitectureView, SequenceView } from "./trace-diagrams";
import { PhoneStatList } from "./phone-disclosure";
import { TraceWaterfall } from "./trace-waterfall";

function attr(spans: { attributes: Record<string, unknown> }[], key: string): string | null {
  for (const span of spans) {
    const value = span.attributes[key];
    if (typeof value === "string" && value) return value;
  }
  return null;
}

// Adopted design (design-lab, 2026-12-30). Differs on purpose: a one-sentence result and the first failed step above the stats, so the reason for an error is read before the span tree.
export function TraceDetailView({ trace }: { trace: TraceDetail }) {
  const summary = summarizeTrace(trace.spans, trace.duration_ms);
  const root = trace.spans.find((span) => span.parent_span_id === null) ?? trace.spans[0];
  // A stored trace can have no spans; guard so the page shows "-" instead of throwing.
  const rootSpans = root ? [root] : [];
  const agentName = attr(rootSpans, "mastra.metadata.agentName");
  const threadId = attr(rootSpans, "mastra.metadata.threadId");
  const userId = attr(rootSpans, "mastra.metadata.userId");
  const modelCalls = trace.spans.filter((span) => typeof span.llm?.model === "string");
  const inputTokens = modelCalls.reduce((sum, span) => sum + (span.llm?.input_tokens ?? 0), 0);
  const outputTokens = modelCalls.reduce((sum, span) => sum + (span.llm?.output_tokens ?? 0), 0);
  const errors = trace.spans.filter((span) => span.status.code === "ERROR").length;

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <Link href="/agent-builder/traces" className="inline-flex min-h-11 items-center gap-1 text-xs md:min-h-0 text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          All traces
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="min-w-0 break-all font-mono text-base font-semibold md:text-xl tracking-tight">{trace.name}</h1>
          {errors > 0 ? <Badge variant="destructive">{errors} error{errors > 1 ? "s" : ""}</Badge> : <Badge variant="outline">OK</Badge>}
        </div>
        <p className="break-all font-mono text-[11px] text-muted-foreground">{trace.trace_id}</p>
        <p className="text-sm">{summary.headline}</p>
        {summary.firstFailure && (
          <div className="space-y-1 rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm">
            <p className="font-medium">First failed step: <span className="font-mono text-xs break-all">{summary.firstFailure.name}</span></p>
            <p className="break-words text-xs text-muted-foreground">{summary.firstFailure.message}</p>
            <p className="text-xs text-muted-foreground">Open the Timeline tab to see the steps around it.</p>
          </div>
        )}
      </div>

      <PhoneStatList className="grid grid-cols-2 gap-x-6 gap-y-3 rounded-lg border bg-card p-4 text-sm sm:grid-cols-4">
        <Stat label="Agent" value={agentName ?? "-"} />
        <Stat secondary label="Started" value={new Date(trace.start_time).toLocaleString()} />
        <Stat label="Duration" value={formatDuration(trace.duration_ms)} />
        <Stat secondary label="Source" value={trace.service_name || "-"} />
        <Stat label="Model calls" value={formatCount(modelCalls.length)} />
        <Stat label="Tokens in / out" value={`${formatCount(inputTokens)} / ${formatCount(outputTokens)}`} />
        <Stat secondary label="Spans" value={formatCount(trace.spans.length)} />
        <Stat secondary label="User" value={userId ?? "-"} />
        <Stat secondary label="Thread" value={threadId ?? "-"} mono />
      </PhoneStatList>

      <Tabs defaultValue="timeline" className="gap-4">
        <TabsList className="h-13! w-full md:h-8! md:w-fit">
          <TabsTrigger value="timeline">Timeline</TabsTrigger>
          <TabsTrigger value="sequence">Sequence</TabsTrigger>
          <TabsTrigger value="architecture">Architecture</TabsTrigger>
        </TabsList>
        <TabsContent value="timeline">
          <TraceWaterfall spans={trace.spans} durationMs={trace.duration_ms} />
        </TabsContent>
        <TabsContent value="sequence">
          <SequenceView sequence={buildTraceSequence(trace.spans)} />
        </TabsContent>
        <TabsContent value="architecture">
          <ArchitectureView architecture={buildTraceArchitecture(trace.spans)} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function Stat({ label, value, mono, secondary }: { label: string; value: string; mono?: boolean; secondary?: boolean }) {
  return (
    <div className={secondary ? "min-w-0 max-md:group-data-[open=false]/stats:hidden" : "min-w-0"}>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className={mono ? "break-all font-mono text-xs md:truncate" : "break-words font-medium md:truncate"}>{value}</dd>
    </div>
  );
}
