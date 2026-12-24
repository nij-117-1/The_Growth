"use client";
// TEMPORARY verification page. Delete.
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { StudioEditor } from "@/features/agent-builder/components/studio/studio-editor";
import { StudioManager } from "@/features/agent-builder/components/studio/studio-manager";
import { TraceDetailView } from "@/features/agent-builder/components/traces/trace-detail-view";
import { TraceList } from "@/features/agent-builder/components/traces/trace-list";
import { PHONE_PAGE } from "@/features/agent-builder/components/phone-page";
import { PageHeader } from "@/features/common/components/page-header";
import { PROMPT_FIELDS } from "@/features/agent-builder/lib/studio-config";

const long = "A_very_long_unbroken_identifier_".repeat(4);
const t = "2026-11-02T10:00:00.000Z";
const body = { name: "Support reply tone " + long, description: "Replies", content: "# Hello\n\n" + "You are friendly. ".repeat(60) };
const item = { id: "p1", createdAt: t, updatedAt: t, versions: [1, 2, 3].map((version) => ({ version, note: version === 2 ? long : "", createdAt: t, body })) };
const ok = async () => ({ ok: true as const, id: "p1" });
const span = (i: number) => ({
  trace_id: "t1", span_id: "s" + i, parent_span_id: i ? "s" + Math.floor((i - 1) / 2) : null,
  name: i % 3 ? "tool: search_knowledge_base_" + i : long, type: "x", start_time: t, end_time: t,
  start_time_ns: i * 1e8, end_time_ns: (i + 2) * 1e8, duration_ms: 200,
  status: { code: i === 3 ? "ERROR" : "OK", message: "" },
  llm: i % 2 ? { provider: "nvidia", model: "nvidia-qwen3-8-27b-non-thinking", input_tokens: 12345, output_tokens: 678 } : null,
  attributes: { "mastra.metadata.agentName": "webui", "mastra.metadata.threadId": long, "gen_ai.input.messages": long },
  events: [], resource: {}, scope: { name: "a", version: "1" },
});
const trace = { trace_id: "0123456789abcdef0123456789abcdef", name: "agent run: webui", service_name: "growth-webui", start_time: t, end_time: t, duration_ms: 1500, span_count: 14, error_count: 1, spans: Array.from({ length: 14 }, (_, i) => span(i)) };

function View() {
  const v = useSearchParams().get("v");
  if (v === "trace") return <TraceDetailView trace={trace} />;
  if (v === "list")
    return <TraceList page={1} limit={1} agents={[]} filters={{ q: "", agentId: "", service: "", errorsOnly: false }}
      result={{ items: [], total: 30, totals: { traces: 1234567, model_calls: 98765, input_tokens: 123456789, output_tokens: 9876543, errors: 12, avg_duration_ms: 12345 }, services: ["a"] }} />;
  return (
    <div className={PHONE_PAGE}>
      <PageHeader title={v === "studio" ? body.name : "Prompt Studio"} description="Version 3 of 3" />
      {v === "studio" ? (
        <StudioEditor itemLabel="Prompt" basePath="/agent-builder/prompts" fields={PROMPT_FIELDS} item={item} actions={{ save: ok, restore: ok, remove: async () => {} }} />
      ) : (
        <StudioManager itemLabel="Prompt" basePath="/agent-builder/prompts" fields={PROMPT_FIELDS} create={ok}
          items={[{ id: "p1", name: long, description: long, versionCount: 3, updatedAt: t }]} />
      )}
    </div>
  );
}

export default function Page() {
  return <Suspense><View /></Suspense>;
}
