import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { SoundsPage } from "@/features/linguistic/sounds/components/SoundsPage";

export const metadata: Metadata = {
  title: "Sounds and Script | Linguistic",
  description: "Learn the letters and sounds, and tell similar ones apart.",
};

export default function RoutePage() {
  return (
    <>
      <SetPageTitle title="Sounds and Script" />
      <SoundsPage />
    </>
  );
}
