import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { SourcesFrame } from "@/features/learn/sources/components/SourcesFrame";
import { ResourceSuggestorPage } from "@/features/learning/resource-suggestor/components/pages/ResourceSuggestorPage";

const DESCRIPTION =
  "Skip the hunt for good material: say what you know and what you want to learn, and get a short ordered list of where to start.";

export const metadata: Metadata = {
  title: "Resources | Sources",
  description: DESCRIPTION,
};

export default function ResourceSuggestorRoutePage() {
  return (
    <>
      <SetPageTitle title="Sources" />
      <SourcesFrame mode="resources" description={DESCRIPTION}>
        <ResourceSuggestorPage />
      </SourcesFrame>
    </>
  );
}
