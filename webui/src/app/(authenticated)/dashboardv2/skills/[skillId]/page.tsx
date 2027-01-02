/** Old /dashboardv2 skill links go to the same skill on the main dashboard. */
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function DashboardV2SkillRedirect({
  params,
  searchParams,
}: {
  params: Promise<{ skillId: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const [{ skillId }, { tab }] = await Promise.all([params, searchParams]);
  redirect(`/dashboard/skills/${encodeURIComponent(skillId)}${tab ? `?tab=${encodeURIComponent(tab)}` : ""}`);
}
