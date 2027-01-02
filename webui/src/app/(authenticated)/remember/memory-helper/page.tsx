import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { MemoryHelperPage } from "@/features/learning/memory-helper/components/pages/MemoryHelperPage";
import { ReviewFrame } from "@/features/remember/review/components/ReviewFrame";

export const metadata: Metadata = {
  title: "Mnemonics | Review",
  description: "Transform complex data into structured mnemonics and a retention plan.",
};

export default function MemoryHelperRoutePage() {
  return (
    <>
      <SetPageTitle title="Review" />
      <ReviewFrame mode="mnemonics" description={metadata.description ?? ""}>
        <MemoryHelperPage />
      </ReviewFrame>
    </>
  );
}
