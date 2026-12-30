// src/app/(authenticated)/agent-builder/skills/page.tsx
/**
 * Skill Studio: a library of skills with a version history for each one.
 */
import { Puzzle } from "lucide-react";
import { PHONE_PAGE } from "@/features/agent-builder/components/phone-page";
import { PageHeader } from "@/features/common/components/page-header";
import { createSkillAction } from "@/features/agent-builder/actions/skill-actions";
import { StudioManager } from "@/features/agent-builder/components/studio/studio-manager";
import { skills } from "@/features/agent-builder/lib/skill-studio";
import { SKILL_EXAMPLES, SKILL_FIELDS, itemSummary } from "@/features/agent-builder/lib/studio-config";

export const dynamic = "force-dynamic";

export default async function SkillStudioPage() {
  const items = await skills.list();

  return (
    <div className={PHONE_PAGE}>
      <PageHeader
        icon={Puzzle}
        title="Skill Studio"
        description="Write skills and keep their history. An agent loads a skill's instructions only when a task calls for it, so the text is sent to the model only then."
      />
      <StudioManager
        itemLabel="Skill"
        basePath="/agent-builder/skills"
        fields={SKILL_FIELDS}
        items={items.map(itemSummary)}
        create={createSkillAction}
        examples={SKILL_EXAMPLES}
      />
    </div>
  );
}
