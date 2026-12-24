import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { RewriterPage } from "@/features/linguistic/rewriter/components/pages/RewriterPage";

export const metadata: Metadata = {
  title: "Rewriter | Linguistic",
  description: "Make your writing clearer or change its tone, and see what was changed and why.",
};

export default function RewriterRoutePage() {
  return (
    <>
      <SetPageTitle title="Rewriter" />
      <RewriterPage />
    </>
  );
}
