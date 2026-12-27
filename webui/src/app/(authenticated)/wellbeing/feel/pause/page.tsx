import type { Metadata } from "next";
import { Breathing } from "@/features/gym/feel/components/Breathing";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export const metadata: Metadata = { title: "Pause and Reframe | Feeling Exercises" };

export default function PausePage() {
  return (
    <>
      <SetPageTitle title="" />
      <Breathing />
    </>
  );
}
