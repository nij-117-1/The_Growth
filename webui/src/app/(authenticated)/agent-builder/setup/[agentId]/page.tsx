// src/app/(authenticated)/agent-builder/setup/[agentId]/page.tsx
/** Edit and test one agent: the user's own, or (administrators) a shared one. */
import { notFound } from "next/navigation";
import { AgentEditor } from "@/features/agent-builder/components/editor/agent-editor";
import { getAgent, toPublicAgent } from "@/features/agent-builder/lib/agent-store";
import { loadEditorData, loadModelChoices } from "@/features/agent-builder/lib/editor-data";
import { findPersonal } from "@/features/agent-builder/lib/personal-store";
import { PERSONAL_PREFIX } from "@/features/agent-builder/lib/personal-model";
import { requireAdminPage, validateIdentity } from "@/features/identity/lib/auth-guard";
import { hasAdminRole } from "@/features/auth/lib/policy";

export const dynamic = "force-dynamic";

export default async function EditAgentPage({ params }: { params: Promise<{ agentId: string }> }) {
  const { agentId } = await params;
  if (agentId.startsWith(PERSONAL_PREFIX)) {
    // Looked up under the signed-in user, so another user's agent is never found.
    const identity = await validateIdentity();
    const own = await findPersonal(identity.username, agentId);
    if (!own) notFound();
    return <AgentEditor key={own.id} personal={own} isAdmin={hasAdminRole(identity.groups)} models={await loadModelChoices()} candidates={[]} prompts={[]} skillLibrary={[]} />;
  }
  await requireAdminPage();
  const agent = await getAgent(agentId);
  if (!agent) notFound();

  const data = await loadEditorData(agent.id);
  const profile = data.models.profiles.find((candidate) => candidate.id === agent.profileId);
  const profileChanged = Boolean(
    profile?.updatedAt && agent.profileUpdatedAt && profile.updatedAt > agent.profileUpdatedAt,
  );

  return <AgentEditor key={agent.id} agent={toPublicAgent(agent)} isAdmin profileChanged={profileChanged} {...data} />;
}
