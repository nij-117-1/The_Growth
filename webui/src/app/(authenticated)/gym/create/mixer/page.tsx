import type { Metadata } from "next";
import { Mixer } from "@/features/gym/create/components/Mixer";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export const metadata: Metadata = { title: "Idea Mixer | Mind Gym" };

export default function MixerPage() {
  return (
    <>
      <SetPageTitle title="" />
      <Mixer />
    </>
  );
}
