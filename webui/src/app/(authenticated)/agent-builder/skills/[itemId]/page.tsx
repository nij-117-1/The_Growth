// src/app/(authenticated)/agent-builder/skills/[itemId]/page.tsx
/**
 * One skill in the Skill Studio: edit it, see its versions, restore one.
 */
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Puzzle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/features/common/components/page-header";
import {
  deleteSkillAction,
  restoreSkillVersionAction,
  saveSkillVersionAction,
} from "@/features/agent-builder/actions/skill-actions";
import { StudioEditor } from "@/features/agent-builder/components/studio/studio-editor";
import { skills } from "@/features/agent-builder/lib/skill-studio";
import { SKILL_FIELDS, latestVersion } from "@/features/agent-builder/lib/studio-config";

export const dynamic = "force-dynamic";

export default async function SkillDetailPage({ params }: { params: Promise<{ itemId: string }> }) {
  const { itemId } = await params;
  const item = await skills.get(itemId);
  if (!item) notFound();

  const current = latestVersion(item);

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Puzzle}
        title={current.body.name}
        description={`Version ${current.version} of ${item.versions.length} · updated ${new Date(item.updatedAt).toLocaleString()}`}
        actions={
          <Button asChild variant="outline" size="sm">
            <Link href="/agent-builder/skills">
              <ArrowLeft aria-hidden="true" />
              All skills
            </Link>
          </Button>
        }
      />
      <StudioEditor
        key={item.updatedAt}
        itemLabel="Skill"
        basePath="/agent-builder/skills"
        fields={SKILL_FIELDS}
        item={item}
        actions={{
          save: saveSkillVersionAction,
          restore: restoreSkillVersionAction,
          remove: deleteSkillAction,
        }}
      />
    </div>
  );
}
