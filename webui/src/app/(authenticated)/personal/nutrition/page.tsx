import { Metadata } from "next";
import { FoodFrame } from "@/features/personal/food/components/FoodFrame";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { NutritionPage } from "@/features/tools/nutrition/components/pages/NutritionPage";

export const metadata: Metadata = {
  title: "Nutrition | Food",
  description: "Vitamin and nutrition checker: see the vitamins, minerals, and macronutrients in a label, a meal photo, or a list of foods.",
};

export default function NutritionRoutePage() {
  return (
    <>
      <SetPageTitle title="Food" />
      <FoodFrame mode="nutrition" description={metadata.description ?? ""}>
        <NutritionPage />
      </FoodFrame>
    </>
  );
}
