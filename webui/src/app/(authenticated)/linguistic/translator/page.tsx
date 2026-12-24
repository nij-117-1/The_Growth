import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { TranslatorPage } from "@/features/linguistic/translator/components/pages/TranslatorPage";

export const metadata: Metadata = {
  title: "Translator | Linguistic",
  description: "Translate between your two languages, listen, learn the key phrases, and practise.",
};

export default function TranslatorRoutePage() {
  return (
    <>
      <SetPageTitle title="Translator" />
      <TranslatorPage />
    </>
  );
}
