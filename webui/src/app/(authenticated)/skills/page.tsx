import type { Metadata } from "next";
import { ListChecks } from "lucide-react";
import { PageHeader } from "@/features/common/components/page-header";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { SkillsOverview } from "@/features/skills/components/SkillsOverview";
import { readSkills } from "@/features/skills/lib/store";
import { dateKey } from "@/features/tools/tasks/lib/dates";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My Skills", description: "Life skills, where you are, and what to do next." };

export default async function SkillsPage() {
  const { username } = await validateIdentity();
  const progress = await readSkills(username).catch((error) => {
    console.error("[skills] Could not read:", error);
    return null;
  });
  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <SetPageTitle title="" />
      <PageHeader icon={ListChecks} title="My Skills" description="Life skills, where you are, and what to do next." />
      {progress === null ? (
        <p role="alert" className="rounded-xl border border-destructive/40 p-4 text-sm text-destructive">Your progress could not be loaded. Nothing was changed. Reload to try again.</p>
      ) : (
        <SkillsOverview progress={progress} today={dateKey(new Date())} />
      )}
    </div>
  );
}
