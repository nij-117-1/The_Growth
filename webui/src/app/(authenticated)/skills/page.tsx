/**
 * Skill manager: every skill in one place (add, edit, use, delete). Skill trees and maps live under
 * Learning, and each skill's board lives on the dashboard; this page links to both.
 */
import { Metadata } from "next";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { getMasterSubjectsForUser } from "@/features/master-subject/lib/context";
import { SkillsPage } from "@/features/skills-page/components/skills-page";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Skills",
  description: "Add, edit, switch and delete your skills in one place.",
};

export default async function SkillsRoute() {
  const identity = await validateIdentity();
  const state = await getMasterSubjectsForUser(identity.username).catch(() => ({ subjects: [], activeId: null }));

  return (
    <div className="mx-auto w-full max-w-6xl">
      <SetPageTitle title="Skills" />
      <SkillsPage state={state} />
    </div>
  );
}
