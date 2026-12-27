import { Suspense } from "react";
import { Metadata } from "next";
import { redirect } from "next/navigation";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { listSavedProjectsAction } from "@/features/learning/projects/actions/saved";
import { ProjectsHubPage } from "@/features/learning/projects/components/pages/ProjectsHubPage";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Projects | Learning",
  description: "Generate hands-on project ideas and keep the ones you want.",
};

interface ProjectsRoutePageProps {
  searchParams: Promise<{ tool?: string }>;
}

export default async function ProjectsRoutePage({ searchParams }: ProjectsRoutePageProps) {
  const params = await searchParams;
  // "Project Suggestions" in the Guides list links here as ?tool=ideas. It is the same job as
  // Generate (hands-on project ideas, saved to the list), so send it to that tab.
  if (params?.tool === "ideas") redirect("/learning/projects?tool=generate");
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
