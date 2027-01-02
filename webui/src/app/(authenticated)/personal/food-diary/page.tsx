import { Metadata } from "next";
import { FoodFrame } from "@/features/personal/food/components/FoodFrame";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { FoodDiaryPage } from "@/features/tools/food-diary/components/FoodDiaryPage";

export const metadata: Metadata = {
  title: "Diary | Food",
  description: "Log meals and supplements, then see calories, vitamins, and minerals for each day and the week.",
};

export default function FoodDiaryRoutePage() {
  return (
    <>
      <SetPageTitle title="Food" />
      <FoodFrame mode="diary" description={metadata.description ?? ""}>
        <FoodDiaryPage />
      </FoodFrame>
    </>
  );
}
