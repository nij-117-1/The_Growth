import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { listSavedProjectsAction } from "@/features/learning/projects/actions/saved";
import { ProjectGeneratePage } from "@/features/learning/projects/components/pages/ProjectGeneratePage";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Generate Project | Learning",
  description: "Generate hands-on project ideas and save the ones you want.",
};

export default async function ProjectGenerateRoutePage() {
  const saved = await listSavedProjectsAction();
  return (
    <>
      <SetPageTitle title="Generate Project" />
      <ProjectGeneratePage initialSaved={saved} />
    </>
  );
}
