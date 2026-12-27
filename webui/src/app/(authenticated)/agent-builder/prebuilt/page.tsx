// src/app/(authenticated)/agent-builder/prebuilt/page.tsx
/**
 * Prebuilt agents: the ready-made assistants for common jobs. All start on; each user can switch any off,
 * and change its model and prompt, for themselves only.
 */
import { Sparkles } from "lucide-react";
import { PHONE_PAGE } from "@/features/agent-builder/components/phone-page";
import { PageHeader } from "@/features/common/components/page-header";
import { PrebuiltAgents } from "@/features/agent-builder/components/prebuilt-agents";
import { loadPrebuiltCards } from "@/features/agent-builder/lib/prebuilt-cards";
import { validateIdentity } from "@/features/identity/lib/auth-guard";

export const dynamic = "force-dynamic";

export default async function PrebuiltAgentsPage() {
  const identity = await validateIdentity();
  const prebuilt = await loadPrebuiltCards(identity.username);

  return (
    <div className={PHONE_PAGE}>
      <PageHeader
        icon={Sparkles}
        title="Prebuilt agents"
        description="Ready-made assistants for common jobs. They are all on from the start. Switch off any you do not want in Chat."
      />
      <PrebuiltAgents agents={prebuilt} />
    </div>
  );
}
