import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { ArxivSuggestPage } from "@/features/learning/arxiv/components/pages/ArxivSuggestPage";

export const metadata: Metadata = {
  title: "arXiv Papers | Learning",
  description: "Find research papers on arXiv for your interest, read them, and ask questions about them.",
};

export default function ArxivRoutePage() {
  return (
    <>
      <SetPageTitle title="arXiv Papers" />
      <ArxivSuggestPage />
    </>
  );
}
