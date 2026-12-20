import { Suspense } from "react";
import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { listSavedProjectsAction } from "@/features/learning/projects/actions/saved";
import { ProjectsHubPage } from "@/features/learning/projects/components/pages/ProjectsHubPage";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Projects | Learning",
  description: "Generate hands-on project ideas, keep the ones you want, and turn one into a full blueprint.",
};

export default async function ProjectsRoutePage() {
  const saved = await listSavedProjectsAction();
  return (
    <>
      <SetPageTitle title="Projects" />
      <Suspense fallback={null}>
        <ProjectsHubPage initialSaved={saved} />
      </Suspense>
    </>
  );
}
