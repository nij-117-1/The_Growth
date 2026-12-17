import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { RecipeFinderPage } from "@/features/tools/recipe-finder/components/pages/RecipeFinderPage";

export const metadata: Metadata = {
  title: "What Can I Cook? | Tools",
  description: "Show a photo or list the food you have and get recipes you can make with it.",
};

export default function RecipeFinderRoutePage() {
  return (
    <>
      <SetPageTitle title="What Can I Cook?" />
      <RecipeFinderPage />
    </>
  );
}
