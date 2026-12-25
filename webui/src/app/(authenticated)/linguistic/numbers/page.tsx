import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { NumbersPage } from "@/features/linguistic/numbers/components/NumbersPage";

export const metadata: Metadata = {
  title: "Numbers and Time | Linguistic",
  description: "Hear prices, times, dates and phone numbers, and type what you heard.",
};

export default function RoutePage() {
  return (
    <>
      <SetPageTitle title="Numbers and Time" />
      <NumbersPage />
    </>
  );
}
