// src/features/agent-builder/lib/trace-flow.ts
/**
 * Call sequence of one trace: who called whom, in order, as a table and a
 * Mermaid sequence diagram. Ported from the trace server's flow.py, using the
 * Mastra span roles (agent, model call, tool call) instead of its generic types.
 */

import { formatCount, spanIo, spanRole, type SpanRole, type TraceSpan } from "./trace-view";

const USER = "User";
const PREVIEW_LIMIT = 300;

export interface FlowStep {
  step: number;
  from: string;
  to: string;
  role: SpanRole;
  name: string;
  span_id: string;
  start_offset_ms: number;
  duration_ms: number;
  status: string;
  input: string | null;
  output: string | null;
}

export interface TraceSequence {
  participants: string[];
  steps: FlowStep[];
  edges: { from: string; to: string; count: number }[];
  mermaid: string;
}

/** Keeps Mermaid labels safe: drops symbols that break the syntax and caps the length. */
function label(text: unknown, limit = 60): string {
  const cleaned = String(text ?? "").replace(/[^\w .()/:+\-]/g, "").trim();
  return cleaned.slice(0, limit) || "?";
}

function preview(value: unknown): string | null {
  if (value === undefined || value === null || value === "") return null;
  const text = typeof value === "string" ? value : JSON.stringify(value);
  return text.slice(0, PREVIEW_LIMIT);
}

function actorOf(span: TraceSpan): string {
  const role = spanRole(span);
  const a = span.attributes;
  if (role === "llm") return `LLM ${span.llm?.model ?? span.name}`;
  if (role === "tool") return `tool ${a["gen_ai.tool.name"] ?? span.name}`;
  if (role === "agent") return `agent ${a["gen_ai.agent.name"] ?? span.name}`;
  return span.name;
}

export function buildTraceSequence(spans: TraceSpan[]): TraceSequence {
  const ids = new Set(spans.map((span) => span.span_id));
  const children = new Map<string | null, TraceSpan[]>();
  for (const span of spans) {
    const parent = span.parent_span_id && ids.has(span.parent_span_id) ? span.parent_span_id : null;
    children.set(parent, [...(children.get(parent) ?? []), span]);
  }
  for (const list of children.values()) list.sort((a, b) => a.start_time_ns - b.start_time_ns);

  const origin = spans.reduce((min, span) => Math.min(min, span.start_time_ns), Number.POSITIVE_INFINITY);
  const steps: FlowStep[] = [];
  const events: [kind: "call" | "return", from: string, to: string, text: string][] = [];
  const participants: string[] = [];
  const agents: string[] = [];
  const participant = (name: string) => {
    if (!participants.includes(name)) participants.push(name);
  };

  // Wrapper and internal spans pass the caller through to their children.
  const visit = (span: TraceSpan, caller: string) => {
    const role = spanRole(span);
    const kids = children.get(span.span_id) ?? [];
    if (role !== "agent" && role !== "llm" && role !== "tool") {
      for (const child of kids) visit(child, caller);
      return;
    }

    const actor = actorOf(span);
    let from = caller;
    if (role !== "agent" && !agents.includes(caller) && agents.length) from = agents[agents.length - 1];
    if (role === "agent") agents.push(actor);

    participant(from);
    participant(actor);
    const tokens = span.llm && (span.llm.input_tokens != null || span.llm.output_tokens != null);
    const base = tokens
      ? `${span.name} (${formatCount(span.llm?.input_tokens ?? 0)} in / ${formatCount(span.llm?.output_tokens ?? 0)} out)`
      : span.name;

    steps.push({
      step: steps.length + 1,
      from,
      to: actor,
      role,
      name: span.name,
      span_id: span.span_id,
      start_offset_ms: Math.round(((span.start_time_ns - origin) / 1e6) * 1000) / 1000,
      duration_ms: span.duration_ms,
      status: span.status.code,
      input: preview(spanIo(span).input),
      output: preview(spanIo(span).output),
    });
    events.push(["call", from, actor, label(base)]);

    for (const child of kids) visit(child, actor);

    if (role === "agent") agents.pop();
    const result =
      span.status.code === "ERROR" ? label(`ERROR ${span.status.message}`) : label(`done ${span.duration_ms} ms`);
    events.push(["return", actor, from, result]);
  };

  participant(USER);
  for (const root of children.get(null) ?? []) visit(root, USER);

  const counts = new Map<string, { from: string; to: string; count: number }>();
  for (const step of steps) {
    const key = `${step.from}|${step.to}`;
    const edge = counts.get(key);
    if (edge) edge.count += 1;
    else counts.set(key, { from: step.from, to: step.to, count: 1 });
  }

  const index = new Map(participants.map((name, i) => [name, `p${i}`]));
  const lines = ["sequenceDiagram"];
  for (const name of participants) {
    lines.push(`    participant ${index.get(name)} as ${label(name)}`);
  }
  for (const [kind, from, to, text] of events) {
    const arrow = kind === "call" ? "->>" : "-->>";
    lines.push(`    ${index.get(from)}${arrow}${index.get(to)}: ${text}`);
  }

  return {
    participants,
    steps,
    edges: [...counts.values()],
    mermaid: lines.join("\n"),
  };
}
