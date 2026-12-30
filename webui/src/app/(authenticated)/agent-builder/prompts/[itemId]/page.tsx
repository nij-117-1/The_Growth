// src/app/(authenticated)/agent-builder/prompts/[itemId]/page.tsx
/**
 * One prompt in the Prompt Studio: edit it, see its versions, restore one.
 */
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Bot, ScrollText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PHONE_PAGE } from "@/features/agent-builder/components/phone-page";
import { hasAdminRole } from "@/features/auth/lib/policy";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { PageHeader } from "@/features/common/components/page-header";
import {
  deletePromptAction,
  restorePromptVersionAction,
  savePromptVersionAction,
} from "@/features/agent-builder/actions/prompt-actions";
import { StudioEditor } from "@/features/agent-builder/components/studio/studio-editor";
import { prompts } from "@/features/agent-builder/lib/prompt-studio";
import { PROMPT_FIELDS, latestVersion } from "@/features/agent-builder/lib/studio-config";

export const dynamic = "force-dynamic";

export default async function PromptDetailPage({ params }: { params: Promise<{ itemId: string }> }) {
  const [{ itemId }, identity] = await Promise.all([params, validateIdentity()]);
  const item = await prompts.get(itemId);
  if (!item) notFound();

  const current = latestVersion(item);

  return (
    <div className={PHONE_PAGE}>
      <PageHeader
        icon={ScrollText}
        title={current.body.name}
        description={`Version ${current.version} of ${item.versions.length} · updated ${new Date(item.updatedAt).toLocaleString()}`}
        actions={
          <>
            {/* Phones use the breadcrumb to go back. */}
            <Button asChild variant="outline" size="sm" className="h-11 max-md:hidden md:h-8">
              <Link href="/agent-builder/prompts">
                <ArrowLeft aria-hidden="true" />
                All prompts
              </Link>
            </Button>
            {hasAdminRole(identity.groups) && (
              <Button asChild size="sm" className="h-11 max-md:border-border max-md:bg-background max-md:text-foreground max-sm:w-full md:h-8">
                <Link href={`/agent-builder/setup/new?prompt=${item.id}`}>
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
        itemLabel="Prompt"
        basePath="/agent-builder/prompts"
        fields={PROMPT_FIELDS}
        exportAs="prompt"
        item={item}
        actions={{
          save: savePromptVersionAction,
          restore: restorePromptVersionAction,
          remove: deletePromptAction,
        }}
      />
    </div>
  );
}
