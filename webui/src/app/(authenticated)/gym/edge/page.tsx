import type { Metadata } from "next";
import { Edge } from "@/features/gym/edge/components/Edge";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export const metadata: Metadata = { title: "The Edge | Mind Gym" };

export default function EdgePage() {
  return (
    <>
      <SetPageTitle title="" />
      <Edge />
    </>
  );
}
