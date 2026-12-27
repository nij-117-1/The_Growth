import type { Metadata } from "next";
import { WaitTen } from "@/features/gym/feel/components/WaitTen";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export const metadata: Metadata = { title: "Wait ten minutes | Feeling Exercises" };

export default function Page() {
  return (
    <>
      <SetPageTitle title="" />
      <WaitTen />
    </>
  );
}
