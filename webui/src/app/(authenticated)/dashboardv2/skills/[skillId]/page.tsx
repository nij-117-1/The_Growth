/**
 * One skill on Dashboard v2 (/dashboardv2/skills/<id>), with its subskills in the v3.2 layout.
 */
import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { SkillPageV2 } from "@/features/dashboard-v2/components/SkillPageV2";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Skill",
  description: "One skill: its level, subskills and apps.",
};

export default async function DashboardV2SkillPage({ params }: { params: Promise<{ skillId: string }> }) {
  const { skillId } = await params;
  return (
    <>
      <SetPageTitle title="" />
      <SkillPageV2 skillId={skillId} />
    </>
  );
}
