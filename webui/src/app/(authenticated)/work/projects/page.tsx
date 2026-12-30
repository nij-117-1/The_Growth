import { Suspense } from "react";
import { Metadata } from "next";
import { redirect } from "next/navigation";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { listSavedProjectsAction } from "@/features/learning/projects/actions/saved";
import { Hammer } from "lucide-react";
import { PageHeader } from "@/features/common/components/page-header";
import { ProjectsHubPage } from "@/features/learning/projects/components/pages/ProjectsHubPage";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Project Recommender | Work",
  description: "Hands-on project ideas matched to your topic, scope, and difficulty level.",
};

interface ProjectsRoutePageProps {
  searchParams: Promise<{ tool?: string }>;
}

export default async function ProjectsRoutePage({ searchParams }: ProjectsRoutePageProps) {
  const params = await searchParams;
  // "Project Suggestions" in the Guides list links here as ?tool=ideas. It is the same job as
  // Generate (hands-on project ideas, saved to the list), so send it to that tab.
  if (params?.tool === "ideas") redirect("/work/projects?tool=generate");
  const saved = await listSavedProjectsAction();
  return (
    <>
      <SetPageTitle title="Project Recommender" />
      <div className="mx-auto w-full max-w-7xl">
        <PageHeader
          icon={Hammer}
          title="Project Recommender"
          description="Hands-on project ideas matched to your topic, scope, and difficulty level."
        />
      </div>
      <Suspense fallback={null}>
        <ProjectsHubPage initialSaved={saved} />
      </Suspense>
    </>
  );
}
