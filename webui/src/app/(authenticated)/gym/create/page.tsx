import type { Metadata } from "next";
import { CreateHub } from "@/features/gym/create/components/CreateHub";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export const metadata: Metadata = { title: "Create | Mind Gym" };

export default function CreatePage() {
  return (
    <>
      <SetPageTitle title="" />
      <CreateHub />
    </>
  );
}
