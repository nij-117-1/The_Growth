// src/app/(authenticated)/agent-builder/prompts/page.tsx
/**
 * Prompt Studio: a library of prompts with a version history for each one.
 */
import { ScrollText } from "lucide-react";
import { PHONE_PAGE } from "@/features/agent-builder/components/phone-page";
import { PageHeader } from "@/features/common/components/page-header";
import { createPromptAction } from "@/features/agent-builder/actions/prompt-actions";
import { StudioManager } from "@/features/agent-builder/components/studio/studio-manager";
import { prompts } from "@/features/agent-builder/lib/prompt-studio";
import { PROMPT_EXAMPLES, PROMPT_FIELDS, itemSummary } from "@/features/agent-builder/lib/studio-config";

export const dynamic = "force-dynamic";

export default async function PromptStudioPage() {
  const items = await prompts.list();

  return (
    <div className={PHONE_PAGE}>
      <PageHeader
        icon={ScrollText}
        title="Prompt Studio"
        description="Reusable instructions for your agents. An agent sends the text to the model as part of its instructions. Each save adds a version you can restore."
      />
      <StudioManager
        itemLabel="Prompt"
        basePath="/agent-builder/prompts"
        fields={PROMPT_FIELDS}
        items={items.map(itemSummary)}
        create={createPromptAction}
        examples={PROMPT_EXAMPLES}
      />
    </div>
  );
}
