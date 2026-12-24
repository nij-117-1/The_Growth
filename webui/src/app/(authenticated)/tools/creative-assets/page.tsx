import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { CreativeAssetsPage } from "@/features/tools/creative-assets/components/pages/CreativeAssetsPage";

export const metadata: Metadata = {
  title: "Creative Assets | Tools",
  description: "Get names, slogans, hashtags or titles to choose from, each with the reason it works.",
};

export default function CreativeAssetsRoutePage() {
  return (
    <>
      <SetPageTitle title="Creative Assets" />
      <CreativeAssetsPage />
    </>
  );
}
