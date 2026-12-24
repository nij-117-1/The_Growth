import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { collectHubItems } from "@/features/learning/sessions-hub/lib/collect";
import { SessionsHub } from "@/features/learning/sessions-hub/components/SessionsHub";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "My Sessions | Learning",
  description: "Skill trees, How to Be 1% paths, courses, and explainer conversations in one place. Start something new or open a saved session.",
};

export default async function SessionsPage() {
  const { items, failed } = await collectHubItems();
  return (
    <>
      <SetPageTitle title="My Sessions" />
      <SessionsHub items={items} failed={failed} />
    </>
  );
}
