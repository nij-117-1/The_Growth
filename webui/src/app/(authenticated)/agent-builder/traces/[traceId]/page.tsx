// src/app/(authenticated)/agent-builder/traces/[traceId]/page.tsx
/**
 * One trace: summary, then the span tree with the selected span's details.
 * Admins only.
 */
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArchitectureView, SequenceView } from "@/features/agent-builder/components/traces/trace-diagrams";
import { TraceWaterfall } from "@/features/agent-builder/components/traces/trace-waterfall";
import { buildTraceArchitecture } from "@/features/agent-builder/lib/trace-architecture";
import { buildTraceSequence } from "@/features/agent-builder/lib/trace-flow";
import { getTrace } from "@/features/agent-builder/lib/trace-store";
import { formatCount, formatDuration } from "@/features/agent-builder/lib/trace-view";
import { validateIdentity } from "@/features/identity/lib/auth-guard";

export const dynamic = "force-dynamic";

function attr(spans: { attributes: Record<string, unknown> }[], key: string): string | null {
  for (const span of spans) {
    const value = span.attributes[key];
    if (typeof value === "string" && value) return value;
  }
  return null;
}

export default async function TraceDetailPage({ params }: { params: Promise<{ traceId: string }> }) {
  const identity = await validateIdentity();
  const isAdmin = identity.groups?.includes("admin") ?? false;
  if (!isAdmin) {
    return <div className="rounded-lg border p-6 text-center text-sm text-muted-foreground">Only administrators can view traces.</div>;
  }

  const { traceId } = await params;
  const trace = await getTrace(traceId);
  if (!trace) notFound();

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
        <Link href="/agent-builder/traces" className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          All traces
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="min-w-0 break-all font-mono text-xl font-semibold tracking-tight">{trace.name}</h1>
          {errors > 0 ? <Badge variant="destructive">{errors} error{errors > 1 ? "s" : ""}</Badge> : <Badge variant="outline">OK</Badge>}
        </div>
        <p className="font-mono text-[11px] text-muted-foreground">{trace.trace_id}</p>
      </div>

      <dl className="grid grid-cols-2 gap-x-6 gap-y-3 rounded-lg border bg-card p-4 text-sm sm:grid-cols-4">
        <Stat label="Agent" value={agentName ?? "-"} />
        <Stat label="Started" value={new Date(trace.start_time).toLocaleString()} />
        <Stat label="Duration" value={formatDuration(trace.duration_ms)} />
        <Stat label="Source" value={trace.service_name || "-"} />
        <Stat label="Model calls" value={formatCount(modelCalls.length)} />
        <Stat label="Tokens in / out" value={`${formatCount(inputTokens)} / ${formatCount(outputTokens)}`} />
        <Stat label="Spans" value={formatCount(trace.spans.length)} />
        <Stat label="User" value={userId ?? "-"} />
        <Stat label="Thread" value={threadId ?? "-"} mono />
      </dl>

      <Tabs defaultValue="timeline" className="gap-4">
        <TabsList>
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

function Stat({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className={mono ? "truncate font-mono text-xs" : "truncate font-medium"}>{value}</dd>
    </div>
  );
}
