import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { MilestonesPage } from "@/features/learning/milestones/components/MilestonesPage";
import { loadMilestonesAction } from "@/features/learning/milestones/actions";
import { loadPathOffer } from "@/features/growth/lib/path-data";
import { validateIdentity } from "@/features/identity/lib/auth-guard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Milestones & Portfolio | Learning",
  description: "Define observable level-up milestones for a skill, attach evidence, and keep a portfolio of what you have achieved.",
};

export default async function MilestonesRoutePage() {
  // Read on the server so the first paint has the data and the read time is not taken during render.
  const identity = await validateIdentity();
  const [initial, path] = await Promise.all([loadMilestonesAction(), loadPathOffer(identity.username)]);
  return (
    <>
      <SetPageTitle title="Milestones & Portfolio" />
      <MilestonesPage initial={initial} path={path} />
    </>
  );
}
