import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { listSavedProjectsAction } from "@/features/learning/projects/actions/saved";
import { ProjectRecommenderPage } from "@/features/learning/projects/components/pages/ProjectRecommenderPage";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Project Recommender | Learning",
  description: "Get practical, hands-on project ideas matched to your topic, scope, and difficulty level.",
};

export default async function ProjectRecommenderRoutePage() {
  const saved = await listSavedProjectsAction();
  return (
    <>
      <SetPageTitle title="Project Recommender" />
      <ProjectRecommenderPage initialSaved={saved} />
    </>
  );
}
