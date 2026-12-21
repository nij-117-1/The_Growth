import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { ArxivPaperPage } from "@/features/learning/arxiv/components/pages/ArxivPaperPage";

export const metadata: Metadata = {
  title: "arXiv Paper | Learning",
  description: "Read an arXiv paper and ask questions about it.",
};

interface ArxivPaperRouteProps {
  params: Promise<{ id: string[] }>;
}

/** The id can contain a slash (old-style ids such as hep-th/9901001), so the route takes all segments. */
export default async function ArxivPaperRoutePage({ params }: ArxivPaperRouteProps) {
  const { id } = await params;
  const paperRef = id.map((part) => decodeURIComponent(part)).join("/");
  return (
    <div className="mx-auto w-full max-w-4xl space-y-6">
      <SetPageTitle title="arXiv Paper" />
      <ArxivPaperPage paperRef={paperRef} />
    </div>
  );
}
