import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { MilestonesPage } from "@/features/learning/milestones/components/MilestonesPage";
import { loadMilestonesAction } from "@/features/learning/milestones/actions";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Milestones & Portfolio | Learning",
  description: "Define observable level-up milestones for a skill, attach evidence, and keep a portfolio of what you have achieved.",
};

export default async function MilestonesRoutePage() {
  // Read on the server so the first paint has the data and the read time is not taken during render.
  const initial = await loadMilestonesAction();
  return (
    <>
      <SetPageTitle title="Milestones & Portfolio" />
      <MilestonesPage initial={initial} />
    </>
  );
}
