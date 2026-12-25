import type { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { StoryPage } from "@/features/linguistic/story/components/StoryPage";

export const metadata: Metadata = {
  title: "Story Time | Linguistic",
  description: "A short story at your level, using words you saved.",
};

export default function StoryRoutePage() {
  return (
    <>
      <SetPageTitle title="Story Time" />
      <StoryPage />
    </>
  );
}
