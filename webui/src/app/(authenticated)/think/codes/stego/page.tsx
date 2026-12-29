import type { Metadata } from "next";
import { StegoLab } from "@/features/gym/stego/components/StegoLab";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export const metadata: Metadata = { title: "Steganography Lab | Mind Gym" };

export default function StegoLabPage() {
  return (
    <>
      <SetPageTitle title="" />
      <StegoLab />
    </>
  );
}
