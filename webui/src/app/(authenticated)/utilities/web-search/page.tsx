import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { WebSearchPage } from "@/features/utilities/web-search/components/WebSearchPage";

export const metadata: Metadata = {
  title: "Web Search | Tools",
  description:
    "Get direct links to real pages, to check a fact or find a source.",
};

export default function WebSearchRoutePage() {
  return (
    <>
      <SetPageTitle title="Web Search" />
      <WebSearchPage />
    </>
  );
}
