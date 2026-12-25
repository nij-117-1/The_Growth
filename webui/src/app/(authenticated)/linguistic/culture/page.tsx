import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { CulturePage } from "@/features/linguistic/culture/components/CulturePage";

export const metadata: Metadata = {
  title: "Culture Guide | Linguistic",
  description: "What to do, what to avoid, and why, with useful phrases.",
};

export default function CultureRoutePage() {
  return (
    <>
      <SetPageTitle title="Culture Guide" />
      <CulturePage />
    </>
  );
}
