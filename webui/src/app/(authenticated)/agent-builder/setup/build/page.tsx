// src/app/(authenticated)/agent-builder/setup/build/page.tsx
/** Build an agent from cards with AI. ?mine= opens a personal agent, ?agent= a shared one. */
import { notFound } from "next/navigation";
import { DeckBuilder, type DeckSource } from "@/features/agent-builder/components/deck/deck-builder";
import { getAgent } from "@/features/agent-builder/lib/agent-store";
import { loadModelChoices } from "@/features/agent-builder/lib/editor-data";
import { ideaFromQuery } from "@/features/agent-builder/lib/build-prefill";
import { draftFromPersonal } from "@/features/agent-builder/lib/personal-model";
import { findPersonal } from "@/features/agent-builder/lib/personal-store";
import { PHONE_PAGE } from "@/features/agent-builder/components/phone-page";
import { hasAdminRole } from "@/features/auth/lib/policy";
import { requireAdminPage, validateIdentity } from "@/features/identity/lib/auth-guard";

export const dynamic = "force-dynamic";

export default async function BuildAgentPage({ searchParams }: { searchParams: Promise<{ agent?: string; mine?: string; idea?: string }> }) {
  const identity = await validateIdentity();
  const { agent: agentId, mine, idea } = await searchParams;
  // A sentence typed on "My agents" (or an example) starts a new build. Saved agents ignore it.
  const initialIdea = ideaFromQuery(idea);
  let source: DeckSource | undefined;

  if (typeof mine === "string") {
    const found = await findPersonal(identity.username, mine);
    if (!found) notFound();
    source = { kind: "personal", id: found.id, draft: draftFromPersonal(found) };
  } else if (typeof agentId === "string") {
    await requireAdminPage();
    const found = await getAgent(agentId);
    if (!found) notFound();
    const { id, name, description, instructions, starters, model, skills } = found;
    source = { kind: "shared", id, name, description, instructions, starters, model, skills };
  }

  return (
    <div className={PHONE_PAGE}>
      <DeckBuilder
        key={source?.id ?? `new:${initialIdea}`}
        isAdmin={hasAdminRole(identity.groups)}
        models={await loadModelChoices()}
        source={source}
        initialIdea={source ? "" : initialIdea}
      />
    </div>
  );
}