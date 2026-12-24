import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { PoetEnginePage } from "@/features/linguistic/poet-engine/components/pages/PoetEnginePage";

export const metadata: Metadata = {
  title: "Poet Engine | Linguistic",
  description: "Learn a word through its meaning, origin, and a short poem.",
};

export default function PoetEngineRoutePage() {
  return (
    <>
      <SetPageTitle title="Poet Engine" />
      <PoetEnginePage />
    </>
  );
}
