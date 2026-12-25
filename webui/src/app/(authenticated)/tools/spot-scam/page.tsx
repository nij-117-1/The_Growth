import type { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { SpotScam } from "@/features/practical/spot-scam/SpotScam";

export const metadata: Metadata = { title: "Spot the scam | Tools", description: "Practise spotting scam messages." };

export default function Page() {
  return (
    <>
      <SetPageTitle title="" />
      <SpotScam />
    </>
  );
}
