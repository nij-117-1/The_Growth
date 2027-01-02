import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { SourcesFrame } from "@/features/learn/sources/components/SourcesFrame";
import { TrendsPage } from "@/features/learning/trends/components/pages/TrendsPage";

const DESCRIPTION =
  "Catch up on what changed in your field in a couple of minutes: a short brief, with a link to every story behind it.";

export const metadata: Metadata = {
  title: "News | Sources",
  description: DESCRIPTION,
};

export default function TrendsRoutePage() {
  return (
    <>
      <SetPageTitle title="Sources" />
      <SourcesFrame mode="news" description={DESCRIPTION}>
        <TrendsPage />
      </SourcesFrame>
    </>
  );
}
