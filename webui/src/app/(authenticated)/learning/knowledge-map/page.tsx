import { Suspense } from "react";
import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { listMapsAction } from "@/features/learning/knowledge-map/actions/maps";
import { listTreesAction } from "@/features/learning/skill-architect/actions/trees";
import { MapsHubPage } from "@/features/learning/knowledge-map/components/MapsHubPage";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Maps & Skills | Learning",
  description: "Grow a knowledge map from what you know, or break a domain into a skill tree.",
};

export default async function KnowledgeMapPage() {
  const [maps, trees] = await Promise.all([listMapsAction(), listTreesAction()]);

  return (
    <>
      <SetPageTitle title="Maps & Skills" />
      <Suspense fallback={null}>
        <MapsHubPage maps={maps} trees={trees} />
      </Suspense>
    </>
  );
}
