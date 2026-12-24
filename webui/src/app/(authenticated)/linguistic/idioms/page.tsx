import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { IdiomGeneratorPage } from "@/features/linguistic/idioms/components/pages/IdiomGeneratorPage";

export const metadata: Metadata = {
  title: "Idioms | Linguistic",
  description: "Learn real idioms: hear them, see them in a dialogue, and practise using them.",
};

export default function IdiomsRoutePage() {
  return (
    <>
      <SetPageTitle title="Idioms" />
      <IdiomGeneratorPage />
    </>
  );
}
