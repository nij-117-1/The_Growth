import { Metadata } from "next";
import { notFound } from "next/navigation";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { getMapAction } from "@/features/learning/knowledge-map/actions/maps";
import { KnowledgeMapEditor } from "@/features/learning/knowledge-map/components/KnowledgeMapEditor";

export const dynamic = "force-dynamic";
export const revalidate = 0;

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const map = await getMapAction(id);
  return { title: map ? `${map.subject} | Knowledge Map` : "Knowledge Map" };
}

export default async function KnowledgeMapDetail({ params }: Props) {
  const { id } = await params;
  const map = await getMapAction(id);
  if (!map) notFound();

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <SetPageTitle title={map.subject} />
      <KnowledgeMapEditor initialMap={map} />
    </div>
  );
}
