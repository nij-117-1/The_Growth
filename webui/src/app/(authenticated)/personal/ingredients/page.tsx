import { Metadata } from "next";
import { FoodFrame } from "@/features/personal/food/components/FoodFrame";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { IngredientsPage } from "@/features/tools/ingredients/components/pages/IngredientsPage";

export const metadata: Metadata = {
  title: "Ingredients | Food",
  description: "Snap a photo of a product's ingredients list for a nutritional health analysis.",
};

export default function IngredientsRoutePage() {
  return (
    <>
      <SetPageTitle title="Food" />
      <FoodFrame mode="ingredients" description={metadata.description ?? ""}>
        <IngredientsPage />
      </FoodFrame>
    </>
  );
}
