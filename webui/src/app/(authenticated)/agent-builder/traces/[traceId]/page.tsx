// src/app/(authenticated)/agent-builder/traces/[traceId]/page.tsx
/**
 * One trace: summary, then the span tree with the selected span's details.
 * Admins only.
 */
import { notFound } from "next/navigation";
import { TraceDetailView } from "@/features/agent-builder/components/traces/trace-detail-view";
import { getTrace } from "@/features/agent-builder/lib/trace-store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";

export const dynamic = "force-dynamic";

export default async function TraceDetailPage({ params }: { params: Promise<{ traceId: string }> }) {
  const identity = await validateIdentity();
  const isAdmin = identity.groups?.includes("admin") ?? false;
  if (!isAdmin) {
    return <div className="rounded-lg border p-6 text-center text-sm text-muted-foreground">Only administrators can view traces.</div>;
  }

  const { traceId } = await params;
  const trace = await getTrace(traceId);
  if (!trace) notFound();

  return <TraceDetailView trace={trace} />;
}
