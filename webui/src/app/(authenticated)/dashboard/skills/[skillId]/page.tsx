/**
 * One skill on the main dashboard (/dashboard/skills/<id>), with its subskills in the v3.2 layout.
 */
import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { SKILL_TABS, SkillPageV2 } from "@/features/dashboard-v2/components/SkillPageV2";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Skill",
  description: "One skill: its level, subskills and apps.",
};

export default async function DashboardSkillPage({
  params,
  searchParams,
}: {
  params: Promise<{ skillId: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const [{ skillId }, { tab }] = await Promise.all([params, searchParams]);
  return (
    <>
      <SetPageTitle title="" />
      <SkillPageV2 skillId={skillId} tab={SKILL_TABS.find((item) => item === tab) ?? "overview"} />
    </>
  );
}
