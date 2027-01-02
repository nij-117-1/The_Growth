import type { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { ChecklistsApp } from "@/features/checklists/components/ChecklistsApp";
import { readChecklistsAction } from "@/features/checklists/lib/actions";

export const metadata: Metadata = {
  title: "Checklists | Organise",
  description: "Make checklists for a trip or any job you repeat, with sections, and start them again.",
};

export default async function Page() {
  const store = await readChecklistsAction();
  return (
    <>
      <SetPageTitle title="" />
      <ChecklistsApp initial={store} />
    </>
  );
}
