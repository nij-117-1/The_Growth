import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { FoodDiaryPage } from "@/features/tools/food-diary/components/FoodDiaryPage";

export const metadata: Metadata = {
  title: "Food Diary | Tools",
  description: "Log meals and supplements, then see calories, vitamins, and minerals for each day and the week.",
};

export default function FoodDiaryRoutePage() {
  return (
    <>
      <SetPageTitle title="Food Diary" />
      <FoodDiaryPage />
    </>
  );
}
