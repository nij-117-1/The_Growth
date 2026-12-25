// src/app/(authenticated)/agent-builder/setup/[agentId]/page.tsx
/** Edit and test one saved agent. */
import { notFound } from "next/navigation";
import { AgentEditor } from "@/features/agent-builder/components/editor/agent-editor";
import { getAgent, toPublicAgent } from "@/features/agent-builder/lib/agent-store";
import { loadEditorData } from "@/features/agent-builder/lib/editor-data";
import { requireAdminPage } from "@/features/identity/lib/auth-guard";

export const dynamic = "force-dynamic";

export default async function EditAgentPage({ params }: { params: Promise<{ agentId: string }> }) {
  await requireAdminPage();
  const { agentId } = await params;
  const agent = await getAgent(agentId);
  if (!agent) notFound();

  const data = await loadEditorData(agent.id);
  const profile = data.models.profiles.find((candidate) => candidate.id === agent.profileId);
  const profileChanged = Boolean(
    profile?.updatedAt && agent.profileUpdatedAt && profile.updatedAt > agent.profileUpdatedAt,
  );

  return <AgentEditor key={agent.id} agent={toPublicAgent(agent)} profileChanged={profileChanged} {...data} />;
}
