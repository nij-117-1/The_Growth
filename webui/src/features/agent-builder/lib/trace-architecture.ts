// src/features/agent-builder/lib/trace-architecture.ts
/**
 * Derives an agent architecture flowchart (Mermaid) from the spans of one trace.
 * Agents, tools, and model calls become nodes. "calls" edges link a component
 * to what it invokes, and "flows" edges link consecutive steps in time order.
 * Wrapper and internal spans (generation, step, processors, memory) are skipped.
 */

import { spanRole, type SpanRole, type TraceSpan } from "./trace-view";

export interface ArchNode {
  id: string;
  key: string;
  label: string;
  role: SpanRole;
  count: number;
}

export interface ArchEdge {
  from: string;
  to: string;
  kind: "calls" | "flows";
  count: number;
}

export interface TraceArchitecture {
  mermaid: string;
  nodes: ArchNode[];
  edges: ArchEdge[];
}

const COMPONENT_ROLES = new Set<SpanRole>(["agent", "llm", "tool"]);

function componentLabel(span: TraceSpan): string {
  const role = spanRole(span);
  if (role === "agent") return `Agent: ${String(span.attributes["gen_ai.agent.name"] ?? span.name)}`;
  if (role === "llm") return `LLM: ${span.llm?.model ?? span.name}`;
  return `Tool: ${String(span.attributes["gen_ai.tool.name"] ?? span.name)}`;
}

function nodeKey(span: TraceSpan): string {
  return `${spanRole(span)}|${componentLabel(span)}`;
}

function escapeLabel(text: string): string {
  return text.replace(/"/g, "'");
}

function shape(role: SpanRole, id: string, label: string): string {
  const text = `"${escapeLabel(label)}"`;
  switch (role) {
    case "agent":
      return `${id}(${text})`;
    case "llm":
      return `${id}{{${text}}}`;
    case "tool":
      return `${id}[[${text}]]`;
    default:
      return `${id}[${text}]`;
  }
}

export function buildTraceArchitecture(spans: TraceSpan[]): TraceArchitecture {
  const byId = new Map(spans.map((span) => [span.span_id, span]));
  const included = new Set(spans.filter((span) => COMPONENT_ROLES.has(spanRole(span))).map((span) => span.span_id));
  const sorted = [...spans].sort((a, b) => a.start_time_ns - b.start_time_ns);

  const nodes = new Map<string, ArchNode>();
  const edges = new Map<string, ArchEdge>();
  const siblings = new Map<string, TraceSpan[]>();
  const ROOT = "__root__";

  const addEdge = (from: string, to: string, kind: ArchEdge["kind"]) => {
    if (from === to) return;
    const key = `${from}|${to}|${kind}`;
    const edge = edges.get(key);
    if (edge) edge.count += 1;
    else edges.set(key, { from, to, kind, count: 1 });
  };

  const ownerOf = (span: TraceSpan): string => {
    let parentId = span.parent_span_id;
    while (parentId) {
      const parent = byId.get(parentId);
      if (!parent) break;
      if (included.has(parentId)) return nodeKey(parent);
      parentId = parent.parent_span_id;
    }
    return ROOT;
  };

  for (const span of sorted) {
    if (!included.has(span.span_id)) continue;
    const key = nodeKey(span);
    const existing = nodes.get(key);
    if (existing) existing.count += 1;
    else nodes.set(key, { id: "", key, label: componentLabel(span), role: spanRole(span), count: 1 });

    const owner = ownerOf(span);
    if (owner !== ROOT) addEdge(owner, key, "calls");

    const group = siblings.get(owner) ?? [];
    group.push(span);
    siblings.set(owner, group);
  }

  for (const group of siblings.values()) {
    for (let i = 1; i < group.length; i += 1) {
      addEdge(nodeKey(group[i - 1]), nodeKey(group[i]), "flows");
    }
  }

  const rootSteps = siblings.get(ROOT) ?? [];
  const ordered = [...nodes.values()];
  ordered.forEach((node, index) => {
    node.id = `n${index}`;
  });
  const idOf = new Map(ordered.map((node) => [node.key, node.id]));
  const nodeIdOf = (key: string) => idOf.get(key) ?? "";

  const lines: string[] = ["flowchart TD", "  start((User))", "  finish((Response))"];
  for (const node of ordered) {
    lines.push(`  ${shape(node.role, node.id, node.label)}`);
  }

  const edgeList = [...edges.values()];
  for (const edge of edgeList) {
    const from = nodeIdOf(edge.from);
    const to = nodeIdOf(edge.to);
    if (!from || !to) continue;
    const verb = edge.kind === "calls" ? "calls" : "then";
    const label = edge.count > 1 ? `${verb} ×${edge.count}` : verb;
    lines.push(edge.kind === "calls" ? `  ${from} -->|${label}| ${to}` : `  ${from} -.->|${label}| ${to}`);
  }

  if (rootSteps.length) {
    lines.push(`  start --> ${nodeIdOf(nodeKey(rootSteps[0]))}`);
    lines.push(`  ${nodeIdOf(nodeKey(rootSteps[rootSteps.length - 1]))} --> finish`);
  }

  lines.push("  classDef agent fill:#dbeafe,stroke:#2563eb,color:#0f172a");
  lines.push("  classDef llm fill:#ede9fe,stroke:#7c3aed,color:#0f172a");
  lines.push("  classDef tool fill:#dcfce7,stroke:#16a34a,color:#0f172a");
  lines.push("  classDef io fill:#fff7ed,stroke:#ea580c,color:#0f172a");
  for (const node of ordered) {
    lines.push(`  class ${node.id} ${node.role}`);
  }
  lines.push("  class start,finish io");

  return { mermaid: lines.join("\n"), nodes: ordered, edges: edgeList };
}
