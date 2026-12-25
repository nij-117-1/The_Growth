import type { Metadata } from "next";
import { Talk } from "@/features/gym/feel/components/Talk";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export const metadata: Metadata = { title: "Everyday Conversations | Mind Gym" };

export default function TalkPage() {
  return (
    <>
      <SetPageTitle title="" />
      <Talk />
    </>
  );
}
