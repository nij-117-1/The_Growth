import { Metadata } from "next";
import { FoodFrame } from "@/features/personal/food/components/FoodFrame";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { RecipeFinderPage } from "@/features/tools/recipe-finder/components/pages/RecipeFinderPage";

export const metadata: Metadata = {
  title: "Recipes | Food",
  description: "What can I cook? Show a photo or list the food you have and get recipes you can make with it.",
};

export default function RecipeFinderRoutePage() {
  return (
    <>
      <SetPageTitle title="Food" />
      <FoodFrame mode="recipes" description={metadata.description ?? ""}>
        <RecipeFinderPage />
      </FoodFrame>
    </>
  );
}
