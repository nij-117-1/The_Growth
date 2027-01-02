import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { SourcesFrame } from "@/features/learn/sources/components/SourcesFrame";
import { ArxivSuggestPage } from "@/features/learning/arxiv/components/pages/ArxivSuggestPage";

const DESCRIPTION = "Go from a topic to the research papers worth your time, then read one and ask it questions.";

export const metadata: Metadata = {
  title: "Papers | Sources",
  description: DESCRIPTION,
};

export default function ArxivRoutePage() {
  return (
    <>
      <SetPageTitle title="Sources" />
      <SourcesFrame mode="papers" description={DESCRIPTION}>
        <ArxivSuggestPage />
      </SourcesFrame>
    </>
  );
}
