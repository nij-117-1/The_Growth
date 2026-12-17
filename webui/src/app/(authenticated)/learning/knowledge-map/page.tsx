import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { listMapsAction } from "@/features/learning/knowledge-map/actions/maps";
import { KnowledgeMapListPage } from "@/features/learning/knowledge-map/components/KnowledgeMapListPage";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Knowledge Map",
  description: "Start from one point, write what you know, and grow a map of branches from it.",
};

export default async function KnowledgeMapPage() {
  const maps = await listMapsAction();

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6">
      <SetPageTitle title="Knowledge Map" />
      <header className="space-y-1">
        <h1 className="text-3xl font-bold tracking-tight">Knowledge Map</h1>
        <p className="text-muted-foreground">Each map is its own subject. Grow it from one point as you learn.</p>
      </header>
      <KnowledgeMapListPage initialMaps={maps} />
    </div>
  );
}
