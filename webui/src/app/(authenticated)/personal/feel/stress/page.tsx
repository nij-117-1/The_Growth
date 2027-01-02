import type { Metadata } from "next";
import { StressNow } from "@/features/gym/feel/components/StressNow";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { FeelFrame } from "@/features/personal/feel/components/FeelFrame";

export const metadata: Metadata = {
  title: "Stressed now | Feel",
  description: "Breathe, sort what is on your mind, and pick one thing to do.",
};

export default function Page() {
  return (
    <>
      <SetPageTitle title="Feel" />
      <FeelFrame mode="stress" description="Breathe, sort what is on your mind into what you can act on and what to let go, then pick one thing. About 5 minutes. Nothing you type here is saved.">
        <StressNow />
      </FeelFrame>
    </>
  );
}
