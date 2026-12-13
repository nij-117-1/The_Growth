// src/app/(authenticated)/agent-builder/traces/page.tsx
/**
 * Agent Traces dashboard. Lists traces stored by the OTLP trace server, with
 * filters for agent, source, errors, and search. Admins only.
 */
import { Activity } from "lucide-react";
import { PageHeader } from "@/features/common/components/page-header";
import { TraceList, type TraceFilterValues } from "@/features/agent-builder/components/traces/trace-list";
import { listAgents } from "@/features/agent-builder/lib/agent-store";
import { listTraces } from "@/features/agent-builder/lib/trace-store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";

export const dynamic = "force-dynamic";

const LIMIT = 25;

function single(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

export default async function AgentTracesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const identity = await validateIdentity();
  const isAdmin = identity.groups?.includes("admin") ?? false;

  if (!isAdmin) {
    return (
      <div className="space-y-6">
        <PageHeader icon={Activity} title="Agent Traces" description="Trace history for agent runs." />
        <div className="rounded-lg border p-6 text-center text-sm text-muted-foreground">
          Only administrators can view traces.
        </div>
      </div>
    );
  }

  const params = await searchParams;
  const page = Math.max(1, Number.parseInt(single(params.page), 10) || 1);
  const filters: TraceFilterValues = {
    q: single(params.q).trim(),
    agentId: single(params.agent),
    service: single(params.service),
    errorsOnly: single(params.errors) === "1",
  };

  const [result, agents] = await Promise.all([
    listTraces(filters, LIMIT, (page - 1) * LIMIT),
    listAgents(),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Activity}
        title="Agent Traces"
        description="Every agent run, model call, and tool call, recorded by the trace server. Open a trace to see its steps."
      />
      <TraceList
        result={result}
        filters={filters}
        agents={agents.map((agent) => ({ id: agent.id, name: agent.name }))}
        page={page}
        limit={LIMIT}
      />
    </div>
  );
}
