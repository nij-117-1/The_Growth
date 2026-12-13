// src/features/agent-builder/lib/trace-view.ts
/**
 * Pure helpers for showing a trace: span types, tree order, and value
 * formatting. Used by the server pages and the client waterfall.
 */

export interface TraceSpan {
  trace_id: string;
  span_id: string;
  parent_span_id: string | null;
  name: string;
  type: string;
  start_time: string;
  end_time: string;
  start_time_ns: number;
  end_time_ns: number;
  duration_ms: number;
  status: { code: string; message: string };
  llm: {
    provider: string | null;
    model: string | null;
    input_tokens: number | null;
    output_tokens: number | null;
  } | null;
  attributes: Record<string, unknown>;
  events: { name: string; time: string; attributes: Record<string, unknown> }[];
  resource: Record<string, unknown>;
  scope: { name: string; version: string };
}

export interface SpanNode {
  span: TraceSpan;
  depth: number;
}

const KIND_LABELS: Record<string, string> = {
  agent_run: "Agent",
  model_generation: "Generation",
  model_step: "Step",
  model_inference: "LLM call",
  model_chunk: "Chunk",
  mcp_tool_call: "Tool",
  processor_run: "Processor",
  memory_operation: "Memory",
  mapping: "Mapping",
};

/** Mastra's span kind (mastra.span.type), falling back to the operation name. */
export function spanKind(span: TraceSpan): string {
  const kind = span.attributes["mastra.span.type"];
  return typeof kind === "string" ? kind : String(span.attributes["gen_ai.operation.name"] ?? span.type);
}

export function spanKindLabel(span: TraceSpan): string {
  const kind = spanKind(span);
  return KIND_LABELS[kind] ?? kind.replace(/_/g, " ");
}

/**
 * Role of a span in a diagram. Agents, model calls, and tool calls are the
 * components. Wrap spans (generation, step) pass through to their children.
 * Anything else (processors, memory, mapping, chunks) is left out.
 */
export type SpanRole = "agent" | "llm" | "tool" | "wrapper" | "other";

const ROLE_BY_KIND: Record<string, SpanRole> = {
  agent_run: "agent",
  model_inference: "llm",
  mcp_tool_call: "tool",
  model_generation: "wrapper",
  model_step: "wrapper",
};

export function spanRole(span: TraceSpan): SpanRole {
  return ROLE_BY_KIND[spanKind(span)] ?? "other";
}

/** True for a span that called the model (the only spans with a model name). */
export function isModelCall(span: TraceSpan): boolean {
  return typeof span.llm?.model === "string";
}

/** Spans in call order: each parent followed by its children, sorted by start time. */
export function flattenSpans(spans: TraceSpan[]): SpanNode[] {
  const ids = new Set(spans.map((span) => span.span_id));
  const children = new Map<string | null, TraceSpan[]>();
  for (const span of spans) {
    const parent = span.parent_span_id && ids.has(span.parent_span_id) ? span.parent_span_id : null;
    children.set(parent, [...(children.get(parent) ?? []), span]);
  }
  for (const list of children.values()) list.sort((a, b) => a.start_time_ns - b.start_time_ns);

  const out: SpanNode[] = [];
  const visit = (span: TraceSpan, depth: number) => {
    out.push({ span, depth });
    for (const child of children.get(span.span_id) ?? []) visit(child, depth + 1);
  };
  for (const root of children.get(null) ?? []) visit(root, 0);
  return out;
}

export function traceOrigin(spans: TraceSpan[]): number {
  return spans.reduce((min, span) => Math.min(min, span.start_time_ns), Number.POSITIVE_INFINITY);
}

export function formatDuration(ms: number): string {
  if (!Number.isFinite(ms)) return "-";
  if (ms < 1000) return `${Math.round(ms)} ms`;
  return `${(ms / 1000).toFixed(ms < 10_000 ? 2 : 1)} s`;
}

export function formatCount(value: number): string {
  return new Intl.NumberFormat("en-US").format(value);
}

/** Pretty-prints a JSON string attribute, or returns the raw text when it isn't JSON. */
export function prettyValue(value: unknown): string {
  if (value === undefined || value === null || value === "") return "";
  if (typeof value === "string") {
    try {
      return JSON.stringify(JSON.parse(value), null, 2);
    } catch {
      return value;
    }
  }
  return JSON.stringify(value, null, 2);
}

/** Input and output for the inspector, from the attribute names each span kind uses. */
export function spanIo(span: TraceSpan): { input: unknown; output: unknown } {
  const a = span.attributes;
  return {
    input: a["gen_ai.input.messages"] ?? a["mastra.agent_run.input"] ?? a["gen_ai.tool.call.arguments"] ?? a["input.value"],
    output: a["gen_ai.output.messages"] ?? a["mastra.agent_run.output"] ?? a["gen_ai.tool.call.result"] ?? a["output.value"],
  };
}
