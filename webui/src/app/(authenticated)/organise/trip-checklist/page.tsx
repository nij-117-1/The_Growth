import type { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { TripChecklist } from "@/features/practical/trip/TripChecklist";
import { readTripAction } from "@/features/practical/trip/actions";

export const metadata: Metadata = { title: "Trip checklist | Organise", description: "Get ready for a trip." };

export default async function Page() {
  const state = await readTripAction();
  return (
    <>
      <SetPageTitle title="" />
      <TripChecklist initial={state} />
    </>
  );
}
