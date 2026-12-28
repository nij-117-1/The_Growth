/**
 * Skill manager: every skill in one place (add, edit, use, delete). Skill trees and maps live under
 * Learning, and each skill's board lives on the dashboard; this page links to both.
 */
import { Metadata } from "next";
import { Layers } from "lucide-react";
import { PageHeader } from "@/features/common/components/page-header";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { getMasterSubjectsForUser } from "@/features/master-subject/lib/context";
import { SkillManager } from "@/features/master-subject/components/skill-manager";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Skills",
  description: "Add, edit, switch and delete your skills in one place.",
};

export default async function SkillsPage() {
  const identity = await validateIdentity();
  const state = await getMasterSubjectsForUser(identity.username).catch(() => ({ subjects: [], activeId: null }));

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <SetPageTitle title="Skills" />
      <PageHeader
        icon={Layers}
        title="Skills"
        description="Every skill you are learning, in one place. The skill in use is the one your tools and AI use. Trees and maps are under Learning, and each skill's board is on the dashboard."
      />
      <SkillManager state={state} />
    </div>
  );
}
