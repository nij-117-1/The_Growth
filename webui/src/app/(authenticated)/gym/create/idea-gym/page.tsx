import type { Metadata } from "next";
import { IdeaGym } from "@/features/gym/create/components/IdeaGym";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export const metadata: Metadata = { title: "Idea Gym | Mind Gym" };

export default function IdeaGymPage() {
  return (
    <>
      <SetPageTitle title="" />
      <IdeaGym />
    </>
  );
}
