import type { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { HomeRoutine } from "@/features/practical/home-routine/HomeRoutine";

export const metadata: Metadata = { title: "Home routine | Tools", description: "A simple cleaning routine with a reminder." };

export default function Page() {
  return (
    <>
      <SetPageTitle title="" />
      <HomeRoutine />
    </>
  );
}
