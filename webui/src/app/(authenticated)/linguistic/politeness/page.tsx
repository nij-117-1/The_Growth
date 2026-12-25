import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { PolitenessPage } from "@/features/linguistic/politeness/components/PolitenessPage";

export const metadata: Metadata = {
  title: "Politeness | Linguistic",
  description: "Say one thing to a friend, a stranger and your manager.",
};

export default function PolitenessRoutePage() {
  return (
    <>
      <SetPageTitle title="Politeness" />
      <PolitenessPage />
    </>
  );
}
