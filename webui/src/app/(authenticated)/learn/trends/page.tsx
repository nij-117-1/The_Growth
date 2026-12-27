import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { TrendsPage } from "@/features/learning/trends/components/pages/TrendsPage";

export const metadata: Metadata = {
  title: "Trends & Latest News | Learning",
  description: "Search the latest news on any topic in the time window you choose, with an AI summary and links to the stories.",
};

export default function TrendsRoutePage() {
  return (
    <>
      <SetPageTitle title="Trends & Latest News" />
      <TrendsPage />
    </>
  );
}
