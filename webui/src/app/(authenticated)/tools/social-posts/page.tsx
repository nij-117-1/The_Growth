import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { SocialPostsPage } from "@/features/tools/social-posts/components/pages/SocialPostsPage";

export const metadata: Metadata = {
  title: "Social Media Post Generator | Tools",
  description: "Turn one idea into ready-to-paste posts that fit the platform and sound like you.",
};

export default function SocialPostsRoutePage() {
  return (
    <>
      <SetPageTitle title="Social Media Post Generator" />
      <SocialPostsPage />
    </>
  );
}
