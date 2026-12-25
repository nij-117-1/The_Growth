import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { SnapPage } from "@/features/linguistic/snap/components/SnapPage";

export const metadata: Metadata = {
  title: "Snap and Learn | Linguistic",
  description: "Photograph a sign, menu, label or bill and learn what it says.",
};

export default function SnapRoutePage() {
  return (
    <>
      <SetPageTitle title="Snap and Learn" />
      <SnapPage />
    </>
  );
}
