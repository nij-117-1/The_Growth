import type { Metadata } from "next";
import { StressNow } from "@/features/gym/feel/components/StressNow";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export const metadata: Metadata = { title: "Stressed now | Feeling Exercises" };

export default function Page() {
  return (
    <>
      <SetPageTitle title="" />
      <StressNow />
    </>
  );
}
