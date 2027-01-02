import type { Metadata } from "next";
import { WaitTen } from "@/features/gym/feel/components/WaitTen";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { FeelFrame } from "@/features/personal/feel/components/FeelFrame";

export const metadata: Metadata = {
  title: "Wait ten minutes | Feel",
  description: "Park an angry reply or an urge for ten minutes before you act.",
};

export default function Page() {
  return (
    <>
      <SetPageTitle title="Feel" />
      <FeelFrame mode="wait" description="Park an angry reply or an urge for ten minutes before you act. Your words stay on screen while you wait.">
        <WaitTen />
      </FeelFrame>
    </>
  );
}
