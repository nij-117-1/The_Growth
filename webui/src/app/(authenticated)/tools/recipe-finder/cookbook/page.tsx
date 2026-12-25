import type { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { Cookbook } from "@/features/tools/recipe-finder/components/cooking/Cookbook";
import { listDishesAction } from "@/features/tools/recipe-finder/cookbook/actions";

export const metadata: Metadata = { title: "My cookbook | Tools", description: "Dishes you have made." };

export default async function Page() {
  const dishes = await listDishesAction();
  return (
    <>
      <SetPageTitle title="" />
      <Cookbook initial={dishes} />
    </>
  );
}
