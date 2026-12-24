import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { LanguageTesterPage } from "@/features/linguistic/language-tester/components/pages/LanguageTesterPage";

export const metadata: Metadata = {
  title: "Multiple-Choice Test | Linguistic",
  description: "Check what you know with questions at your level, with every answer explained.",
};

export default function LanguageTesterRoutePage() {
  return (
    <>
      <SetPageTitle title="Multiple-Choice Test" />
      <LanguageTesterPage />
    </>
  );
}
