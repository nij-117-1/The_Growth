import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { NutritionPage } from "@/features/tools/nutrition/components/pages/NutritionPage";

export const metadata: Metadata = {
  title: "Vitamin & Nutrition Checker | Tools",
  description: "Check the vitamins, minerals, and macronutrients in a label, a meal photo, or a list of foods.",
};

export default function NutritionRoutePage() {
  return (
    <>
      <SetPageTitle title="Vitamin & Nutrition Checker" />
      <NutritionPage />
    </>
  );
}
