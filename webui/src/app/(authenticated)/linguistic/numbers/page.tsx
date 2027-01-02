import { Metadata } from "next";
import { ListeningFrame } from "@/features/linguistic/listening/components/ListeningFrame";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { NumbersPage } from "@/features/linguistic/numbers/components/NumbersPage";

export const metadata: Metadata = {
  title: "Numbers by Ear | Listening",
  description: "Hear prices, times, dates and phone numbers, and type what you heard.",
};

export default function RoutePage() {
  return (
    <>
      <SetPageTitle title="Listening" />
      <ListeningFrame mode="numbers" description={metadata.description ?? ""}>
        <NumbersPage />
      </ListeningFrame>
    </>
  );
}
