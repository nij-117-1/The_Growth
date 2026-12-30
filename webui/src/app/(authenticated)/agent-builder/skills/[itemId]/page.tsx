// src/app/(authenticated)/agent-builder/skills/[itemId]/page.tsx
/**
 * One skill in the Skill Studio: edit it, see its versions, restore one.
 */
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Bot, Puzzle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PHONE_PAGE } from "@/features/agent-builder/components/phone-page";
import { hasAdminRole } from "@/features/auth/lib/policy";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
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
  const [{ itemId }, identity] = await Promise.all([params, validateIdentity()]);
  const item = await skills.get(itemId);
  if (!item) notFound();

  const current = latestVersion(item);

  return (
    <div className={PHONE_PAGE}>
      <PageHeader
        icon={Puzzle}
        title={current.body.name}
        description={`Version ${current.version} of ${item.versions.length} · updated ${new Date(item.updatedAt).toLocaleString()}`}
        actions={
          <>
            {/* Phones use the breadcrumb to go back. */}
            <Button asChild variant="outline" size="sm" className="h-11 max-md:hidden md:h-8">
              <Link href="/agent-builder/skills">
                <ArrowLeft aria-hidden="true" />
                All skills
              </Link>
            </Button>
            {hasAdminRole(identity.groups) && (
              <Button asChild size="sm" className="h-11 max-md:border-border max-md:bg-background max-md:text-foreground max-sm:w-full md:h-8">
                <Link href={`/agent-builder/setup/new?skill=${item.id}`}>
                  <Bot aria-hidden="true" />
                  Use in a new agent
                </Link>
              </Button>
            )}
          </>
        }
      />
      <StudioEditor
        key={item.updatedAt}
        itemLabel="Skill"
        basePath="/agent-builder/skills"
        fields={SKILL_FIELDS}
        exportAs="skill"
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
